// RSK-15 nas regras v2 geradas (F6-T06.b; plano §5.5): quantos acessos (get, getAfter, exists, existsAfter) o lote da
// venda usa, contra os limites do Firestore (10 por documento e 20 por lote). A conta estática vem do gerador (a união
// dos ramos de cada regra, sem cache); a medida vem do emulador: cada documento do lote ganha N `exists` artificiais,
// cada um num documento diferente (sem cache), e o teste acha o maior N aceito. Usado = 20 − folga.
// Os contribuidores futuros (plano §4.8) entram por uma coleção de teste com 2 acessos, como um contador.
import type { Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { configuracaoDoEmulador } from '../../../scripts/emu/portas.mjs';
import { contarAcessos } from '../../../scripts/rules/acessos';
import { LIMITE_DE_ACESSOS_POR_DOCUMENTO, LIMITE_DE_ACESSOS_POR_LOTE } from '../../../scripts/rules/montar';
import { carrinho, type DocumentoDoLote, gravarLoteDaVenda, ITENS_DA_MAIOR_VENDA } from './loteDaVenda';
import { sementeDasOperacoes } from './operacoes';
import { banco, encerrarAmbiente, iniciarAmbiente, REGRAS_V2, semear, VENDEDOR } from './suporte';

const DOCUMENTOS: readonly DocumentoDoLote[] = ['venda', 'estoque', 'resumo', 'uso', 'auditoria'];

/** Onde cada documento do lote ganha a folga: o início das condições das suas regras. */
const PONTOS: Readonly<Record<DocumentoDoLote, readonly string[]>> = {
  venda: ['allow create: if esquemaLojaVendas(request.resource.data) && vendaNova('],
  estoque: ['allow update: if esquemaEmpresaEstoques(request.resource.data)\n'],
  resumo: ['allow create: if resumoDaOperacao(', 'allow update: if resumoDaOperacao('],
  uso: ['allow create: if usoDoMes(', 'allow update: if usoDoMes('],
  auditoria: ['allow create: if auditoriaNova('],
};
/** As regras de cada documento, na conta estática do gerador (caminho e operação). */
const REGRA_DO_DOCUMENTO: Readonly<Record<DocumentoDoLote, readonly [string, string]>> = {
  venda: ['/Empresas/{e}/Lojas/{l}/Vendas/{id}', 'create'],
  estoque: ['/Empresas/{e}/Estoques/{dep}', 'update'],
  resumo: ['/Empresas/{e}/Lojas/{l}/Resumos/{dia}', 'create'],
  uso: ['/Empresas/{e}/Uso/{mes}', 'create'],
  auditoria: ['/Empresas/{e}/Auditoria/{id}', 'create'],
};
const CONTRIBUIDOR = [
  '    match /Empresas/{e}/Lojas/{l}/ContribuidoresFuturos/{id} {',
  '      allow create, update: if operacaoNova(e, request.resource.data)',
  "        && operacao(e, request.resource.data).entidade == 'Venda';",
  '    }',
].join('\n');
const ACESSOS_POR_CONTRIBUIDOR = 2;

const estatico = contarAcessos(REGRAS_V2);
const estaticoDe = (d: DocumentoDoLote) => {
  const [caminho, operacao] = REGRA_DO_DOCUMENTO[d];
  const regra = estatico.find((r) => r.caminho === caminho && r.operacoes.split(', ').includes(operacao));
  if (!regra) throw new Error(`regra sem conta estática: ${caminho} ${operacao}`);
  return regra.acessos;
};
const ESTATICO_DO_LOTE = DOCUMENTOS.reduce((soma, d) => soma + estaticoDe(d), 0);

type Folga = Partial<Record<DocumentoDoLote, number>>;

function regrasCom(folga: Folga): string {
  let regras = REGRAS_V2.replace(/\n {2}\}\n\}\s*$/, `\n${CONTRIBUIDOR}\n  }\n}\n`);
  for (const d of DOCUMENTOS) {
    const n = folga[d] ?? 0;
    if (n === 0) continue;
    const chamadas = Array.from({ length: n }, (_, i) => `!exists(/databases/$(database)/documents/Folga/${d}-${i})`);
    for (const ponto of PONTOS[d]) {
      if (!regras.includes(ponto)) throw new Error(`ponto de medição ausente: ${ponto}`);
      regras = regras.replace(ponto, ponto.replace(' if ', ` if ${chamadas.join(' && ')} && `));
    }
  }
  return regras;
}

let projeto = '';
async function carregar(regras: string): Promise<void> {
  const { host, port } = configuracaoDoEmulador(process.env).emuladores.firestore;
  const r = await fetch(`http://${host}:${port}/emulator/v1/projects/${projeto}:securityRules`, {
    method: 'PUT',
    body: JSON.stringify({ rules: { files: [{ content: regras }] } }),
  });
  if (!r.ok) throw new Error(`regras recusadas: ${(await r.text()).slice(0, 500)}`);
}

interface Cenario {
  readonly itens: number;
  readonly contribuidores: number;
  /** Venda num mês novo: o resumo e o uso nascem no lote. */
  readonly criarContadores?: boolean;
}
let vendas = 0;
const motivos: string[] = [];
async function aceito(cenario: Cenario, folga: Folga): Promise<boolean> {
  await carregar(regrasCom(folga));
  vendas += 1;
  try {
    await gravarLoteDaVenda(banco(VENDEDOR) as Firestore, {
      uid: VENDEDOR,
      vendaId: `medida-${vendas}`,
      itens: carrinho(cenario.itens),
      contribuidores: cenario.contribuidores,
      ...(cenario.criarContadores ? { registradaEm: new Date(Date.UTC(2000, vendas, 15, 15)) } : {}),
    });
    return true;
  } catch (erro) {
    motivos.push(String(erro).split('\n').slice(0, 2).join(' ').slice(0, 300));
    return false;
  }
}

/** N exists espalhados pelos 5 documentos, para nenhum chegar a 10 antes de o lote chegar a 20. */
const espalhado = (n: number): Folga =>
  Object.fromEntries(
    DOCUMENTOS.map((d, i) => [d, Math.floor(n / DOCUMENTOS.length) + (i < n % DOCUMENTOS.length ? 1 : 0)]),
  );

/** Maior N aceito (busca binária: mais chamadas nunca fazem o lote passar); −1 se nem sem folga passa. */
async function maiorFolga(cenario: Cenario, teto = LIMITE_DE_ACESSOS_POR_LOTE): Promise<number> {
  let aceitoAte = -1;
  let negado = teto + 1;
  while (negado - aceitoAte > 1) {
    const meio = Math.floor((aceitoAte + negado) / 2);
    if (await aceito(cenario, espalhado(meio))) aceitoAte = meio;
    else negado = meio;
  }
  return aceitoAte;
}

const relatorio: string[] = [];

beforeAll(async () => {
  await iniciarAmbiente('acessos', regrasCom({}));
  projeto = `${configuracaoDoEmulador(process.env).projeto}-acessos`;
  await semear(sementeDasOperacoes());
  // Uma venda antes, para o resumo do dia e o uso do mês já existirem (o caso comum: incremento).
  await gravarLoteDaVenda(banco(VENDEDOR), { uid: VENDEDOR, vendaId: 'aquecimento', itens: carrinho(1) });
});

afterAll(async () => {
  console.info(
    `\nRSK-15 nas regras v2: estático do lote ${ESTATICO_DO_LOTE} (` +
      DOCUMENTOS.map((d) => `${d} ${estaticoDe(d)}`).join(', ') +
      `)\n${relatorio.join('\n')}\nÚltima negação: ${motivos.at(-1) ?? '-'}`,
  );
  await encerrarAmbiente();
});

describe('RSK-15: acessos do lote da venda nas regras v2', { timeout: 600_000 }, () => {
  const maior = { itens: ITENS_DA_MAIOR_VENDA, contribuidores: 0 };

  it('a conta estática cabe nos limites, com cada documento abaixo de 10', () => {
    for (const d of DOCUMENTOS) expect(estaticoDe(d)).toBeLessThanOrEqual(LIMITE_DE_ACESSOS_POR_DOCUMENTO);
    expect(ESTATICO_DO_LOTE).toBeLessThanOrEqual(LIMITE_DE_ACESSOS_POR_LOTE);
  });

  it('o emulador aplica os limites: um excesso no lote ou num documento é negado', async () => {
    expect(await aceito(maior, {})).toBe(true);
    expect(await aceito(maior, espalhado(LIMITE_DE_ACESSOS_POR_LOTE))).toBe(false);
    expect(await aceito(maior, { auditoria: LIMITE_DE_ACESSOS_POR_DOCUMENTO + 1 })).toBe(false);
  });

  it('a maior venda real usa no máximo a conta estática', async () => {
    const folga = await maiorFolga(maior);
    relatorio.push(`  maior venda (${ITENS_DA_MAIOR_VENDA} itens): folga ${folga} → usa ${20 - folga} de 20`);
    expect(LIMITE_DE_ACESSOS_POR_LOTE - folga).toBeLessThanOrEqual(ESTATICO_DO_LOTE);
  });

  it('criando o resumo do dia e o uso do mês no lote, também', async () => {
    const folga = await maiorFolga({ ...maior, criarContadores: true });
    relatorio.push(`  criando os contadores: folga ${folga} → usa ${20 - folga} de 20`);
    expect(LIMITE_DE_ACESSOS_POR_LOTE - folga).toBeLessThanOrEqual(ESTATICO_DO_LOTE);
  });

  it('com contribuidores futuros (2 acessos cada): os que cabem na conta estática passam', async () => {
    const cabem = Math.floor((LIMITE_DE_ACESSOS_POR_LOTE - ESTATICO_DO_LOTE) / ACESSOS_POR_CONTRIBUIDOR);
    expect(await aceito({ ...maior, contribuidores: cabem }, {})).toBe(true);
    const folga4 = await maiorFolga({ ...maior, contribuidores: 4 });
    relatorio.push(`  ${cabem} contribuidor(es) cabem na conta estática; com 4, folga medida ${folga4}`);
    expect(folga4).toBeGreaterThanOrEqual(0);
  });
});
