// Protótipo do RSK-15 (F6-T06.a): mede, no emulador, quantos acessos (get, exists, getAfter, existsAfter) o lote da
// venda v2 usa nas regras de protótipo, contra os limites do Firestore: 10 por documento e 20 por lote.
// Método: as funções `folga*` de `venda.rules` ganham N `exists` artificiais, cada um num documento diferente (sem
// cache), e o teste acha o maior N que o emulador ainda aceita. Usado = limite − folga. A conta estática, linha a
// linha, está nos comentários [acesso] de `venda.rules` e no registro da tarefa.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configuracaoDoEmulador } from '../../../scripts/emu/portas.mjs';
import {
  carregarRegras,
  carrinhoSintetico,
  type DocumentoDoLote,
  gravarLoteDaVenda,
  ITENS_DA_MAIOR_VENDA,
  prepararDados,
  REGRAS_DO_PROTOTIPO,
  VENDEDOR,
} from './loteDaVenda';

const LIMITE_DO_LOTE = 20;
const LIMITE_DO_DOCUMENTO = 10;
const DOCUMENTOS: readonly DocumentoDoLote[] = ['venda', 'estoque', 'resumo', 'uso', 'auditoria'];

/** Conta estática (sem cache), dos comentários [acesso] de `venda.rules`. */
const ESTATICO: Record<DocumentoDoLote, number> = { venda: 4, estoque: 3, resumo: 2, uso: 2, auditoria: 1 };
const ESTATICO_POR_CONTRIBUIDOR = 2;
const estaticoDoLote = (contribuidores: number) =>
  Object.values(ESTATICO).reduce((a, b) => a + b, 0) + contribuidores * ESTATICO_POR_CONTRIBUIDOR;

let ambiente: RulesTestEnvironment;
let vendas = 0;

type Folga = Partial<Record<DocumentoDoLote, number>>;

/** Como medir: a chamada artificial (`exists` ou `existsAfter`) e se cada uma aparece duas vezes (mesmo caminho). */
interface Medida {
  readonly duplicar?: boolean;
  readonly chamada?: 'exists' | 'existsAfter';
}

function regrasCom(folga: Folga, { duplicar = false, chamada = 'exists' }: Medida = {}): string {
  let regras = REGRAS_DO_PROTOTIPO;
  const trocar = (de: string, para: string) => {
    if (!regras.includes(de)) throw new Error(`Ponto de medição ausente em venda.rules: ${de}`);
    regras = regras.replace(de, para);
  };
  for (const documento of DOCUMENTOS) {
    const n = folga[documento] ?? 0;
    if (n === 0) continue;
    const chamadas = Array.from({ length: n }, (_, i) => {
      const chamadaArtificial = `!${chamada}(/databases/$(database)/documents/Folga/${documento}-${i})`;
      return duplicar ? `${chamadaArtificial} && ${chamadaArtificial}` : chamadaArtificial;
    }).join(' && ');
    trocar(`return true; } // FOLGA:${documento}`, `return ${chamadas}; } // FOLGA:${documento}`);
  }
  return regras;
}

interface Cenario {
  readonly itens: number;
  readonly contribuidores: number;
  /** Venda num mês e num dia novos: o resumo e o uso são criados, em vez de incrementados. */
  readonly criarContadores?: boolean;
}

/** Erros de negação do último teste, para mostrar o motivo no relatório. */
const motivos: string[] = [];

async function loteAceito(cenario: Cenario, folga: Folga, medida: Medida = {}): Promise<boolean> {
  await carregarRegras(regrasCom(folga, medida));
  vendas += 1;
  const db = ambiente.authenticatedContext(VENDEDOR).firestore() as unknown as Firestore;
  try {
    await gravarLoteDaVenda(db, {
      uid: VENDEDOR,
      vendaId: `medida-${vendas}`,
      itens: carrinhoSintetico(cenario.itens),
      contribuidores: cenario.contribuidores,
      // Um mês novo a cada venda (no passado, que as regras aceitam), para os contadores nascerem no lote.
      ...(cenario.criarContadores ? { registradaEm: new Date(Date.UTC(2000, vendas, 15, 15)) } : {}),
    });
    return true;
  } catch (erro) {
    motivos.push(String(erro).split('\n').slice(0, 2).join(' ').slice(0, 300));
    return false;
  }
}

/** Maior N (de 0 a `teto`) que o emulador aceita; −1 se nem o lote sem folga passa. */
async function maiorFolga(
  cenario: Cenario,
  distribuir: (n: number) => Folga,
  medida: Medida = {},
  teto = 30,
): Promise<number> {
  // Busca binária: aceitar é monótono em N (mais chamadas nunca fazem o lote passar).
  let aceito = -1;
  let negado = teto + 1;
  while (negado - aceito > 1) {
    const meio = Math.floor((aceito + negado) / 2);
    if (await loteAceito(cenario, distribuir(meio), medida)) aceito = meio;
    else negado = meio;
  }
  return aceito;
}

/** N exists espalhados pelos 5 documentos, para nenhum chegar a 10 antes de o lote chegar a 20. */
function espalhado(n: number): Folga {
  return Object.fromEntries(
    DOCUMENTOS.map((documento, i) => [
      documento,
      Math.floor(n / DOCUMENTOS.length) + (i < n % DOCUMENTOS.length ? 1 : 0),
    ]),
  );
}

const relatorio: string[] = [];

beforeAll(async () => {
  const { projeto, emuladores } = configuracaoDoEmulador(process.env);
  ambiente = await initializeTestEnvironment({
    projectId: projeto,
    firestore: { rules: REGRAS_DO_PROTOTIPO, host: emuladores.firestore.host, port: emuladores.firestore.port },
  });
  await prepararDados(ambiente);
  // Uma venda antes, para o resumo do dia e o uso do mês já existirem (o caso comum: incremento).
  await gravarLoteDaVenda(ambiente.authenticatedContext(VENDEDOR).firestore() as unknown as Firestore, {
    uid: VENDEDOR,
    vendaId: 'aquecimento',
    itens: carrinhoSintetico(1),
  });
});

afterAll(async () => {
  console.info(`\nRSK-15: medição no emulador\n${relatorio.join('\n')}\nÚltima negação: ${motivos.at(-1) ?? '-'}`);
  await ambiente.cleanup();
});

describe('RSK-15: acessos do lote da venda nas regras', { timeout: 300_000 }, () => {
  const maior = { itens: ITENS_DA_MAIOR_VENDA, contribuidores: 0 };

  it('o emulador aplica o limite de acessos: um excesso grande é negado', async () => {
    expect(await loteAceito(maior, {})).toBe(true);
    expect(await loteAceito(maior, espalhado(LIMITE_DO_LOTE))).toBe(false);
    expect(await loteAceito(maior, { auditoria: LIMITE_DO_DOCUMENTO + 1 })).toBe(false);
  });

  it('por documento: folga até o limite de 10 (ou até o limite do lote, se este vier antes)', async () => {
    for (const documento of DOCUMENTOS) {
      const folga = await maiorFolga(maior, (n) => ({ [documento]: n }));
      const limitado = Math.min(LIMITE_DO_DOCUMENTO - ESTATICO[documento], LIMITE_DO_LOTE - estaticoDoLote(0));
      relatorio.push(
        `  ${documento}: folga ${folga} → usa ${LIMITE_DO_DOCUMENTO - folga} se o limite do documento vier antes ` +
          `(estático ${ESTATICO[documento]}; folga esperada sem cache ${limitado})`,
      );
      expect(folga).toBeGreaterThanOrEqual(0);
    }
  });

  it('cache: a mesma chamada, no mesmo documento, repetida na regra conta uma vez só', async () => {
    const simples = await maiorFolga(maior, (n) => ({ auditoria: n }));
    const duplicada = await maiorFolga(maior, (n) => ({ auditoria: n }), { duplicar: true });
    relatorio.push(`  auditoria com cada exists artificial duas vezes: folga ${duplicada} (uma vez: ${simples})`);
    expect(duplicada).toBe(simples);
  });

  it('existsAfter num documento fora do lote conta como exists', async () => {
    const comExists = await maiorFolga(maior, espalhado);
    const comExistsAfter = await maiorFolga(maior, espalhado, { chamada: 'existsAfter' });
    relatorio.push(`  lote com folga em exists: ${comExists}; em existsAfter (fora do lote): ${comExistsAfter}`);
    expect(comExistsAfter).toBe(comExists);
  });

  for (const cenario of [
    { itens: 1, contribuidores: 0 },
    { itens: ITENS_DA_MAIOR_VENDA, contribuidores: 0 },
    { itens: ITENS_DA_MAIOR_VENDA, contribuidores: 0, criarContadores: true },
    { itens: ITENS_DA_MAIOR_VENDA, contribuidores: 1 },
    { itens: ITENS_DA_MAIOR_VENDA, contribuidores: 2 },
  ] satisfies Cenario[]) {
    const nome =
      `${cenario.itens} ${cenario.itens === 1 ? 'item' : 'itens'}, ${cenario.contribuidores} contribuidor(es)` +
      (cenario.criarContadores ? ', criando resumo e uso' : '');
    it(`lote inteiro: ${nome} cabe em 20`, async () => {
      const folga = await maiorFolga(cenario, espalhado);
      const usado = LIMITE_DO_LOTE - folga;
      relatorio.push(
        `  lote (${nome}): folga ${folga} → usa ${usado} de ${LIMITE_DO_LOTE} (estático, sem cache: ` +
          `${estaticoDoLote(cenario.contribuidores)})`,
      );
      expect(folga).toBeGreaterThanOrEqual(0);
      expect(usado).toBeLessThanOrEqual(estaticoDoLote(cenario.contribuidores));
    });
  }
});
