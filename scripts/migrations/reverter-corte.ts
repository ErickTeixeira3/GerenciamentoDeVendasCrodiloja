// `scripts/migrations/reverter-corte.ts` (F6-T08; plano §6.1, "Reversão depois da virada"; RSK-16): depois de republicar o
// app e as regras anteriores (com a raiz liberada para escrita), traz de volta para a raiz, no formato v1, as vendas e
// os movimentos de estoque feitos no modelo novo depois da virada (`lib/reversao.ts`).
//
// Uso (na raiz do repositório):
//   node scripts/modelo/executar.mjs scripts/migrations/reverter-corte.ts --empresa <id> [--env emulator|hml|prod]
//        [--apply] [--confirmar <código>] [--backup-antes <pasta>]
//   node scripts/modelo/executar.mjs scripts/migrations/reverter-corte.ts --empresa <id> --desfazer <pasta> [--env …]
//        [--confirmar <código>]
//
// - Simula por padrão: vendas novas e alteradas, movimentos, produtos e unidades, avisos e o código de confirmação.
// - `--apply` grava em lotes de até 400, com pré-condição em cada documento, pela trava do `ops:restaurar`. Na
//   homologação e na produção, só com `--confirmar <código da simulação>`; na produção, também com `--backup-antes`
//   (backup completo de no máximo 60 minutos) e a confirmação do usuário (AGENTS.md §6). Depois relê o que gravou e
//   confere que nenhuma venda ficou diferente da v2.
// - Registra a execução em `Migracoes/{empresa}-{carimbo}-REVERSAO` (no primeiro lote) e guarda o arquivo de
//   desfazer, como as migrações. Uma segunda reversão da mesma virada é recusada (os movimentos seriam somados de
//   novo): desfaça a primeira antes.
// - Na tela aparecem só ids e contagens; os e-mails (que o formato v1 grava em `criadoPor`) nunca são impressos.
import { parseArgs } from 'node:util';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { caminhosDaEmpresa } from '../modelo/caminhosV2';
import { validarDocumentoV2 } from '../modelo/validacao';
import { caminhoNaUrl, caminhoRelativo, idParaExibir } from '../ops/lib/documentos.mjs';
import { codigoDeConfirmacao, emLotes } from '../ops/lib/restauracao.mjs';
import { conferirBackupAntes } from '../ops/lib/travaDaProducao.mjs';
import { lerContasDaNuvem, lerContasDoEmulador } from './lib/auth';
import { ATOR_DA_MIGRACAO } from './lib/comuns';
import { gravarArquivoDoDesfazer, pastaDoDesfazer, type Ambiente, type ItemDoDesfazer } from './lib/desfazer';
import { desfazerExecucao } from './lib/desfazerExecucao';
import { configDaEmpresa } from './lib/empresas';
import { LIMITE_DO_LOTE_DA_MIGRACAO, type Destino } from './lib/executor';
import { ESCRITAS_POR_DIA_NO_SPARK } from './lib/plano';
import { planejarReversao, type DocLido, type EntradaDaReversao, type PlanoDaReversao } from './lib/reversao';
import {
  codificarCampos,
  decodificarCampos,
  instante,
  mesmoDocumento,
  type CamposRest,
  type Documento,
} from './lib/valores';
import { abrirDestino } from './migrar';

const AMBIENTES: readonly Ambiente[] = ['emulator', 'hml', 'prod'];
/** Nome da reversão em `Migracoes` (`migracao`). */
export const REVERSAO = 'REVERSAO';

class Recusa extends Error {}
const recusar = (mensagem: string): never => {
  throw new Recusa(mensagem);
};

export async function principal(argumentos: string[]): Promise<number> {
  try {
    return await reverter(argumentos);
  } catch (erro) {
    console.error(erro instanceof Recusa ? erro.message : `Erro: ${(erro as Error).message}`);
    return 1;
  }
}

/** Todos os documentos de uma coleção (sem as subcoleções), com o formato REST e o `updateTime`. */
async function lerColecao(destino: Destino, colecao: string): Promise<Map<string, DocLido>> {
  const docs = new Map<string, DocLido>();
  let pagina = '';
  do {
    const sufixo = `?pageSize=300${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`;
    const r = await destino.ler('GET', `${destino.raiz}/documents/${caminhoNaUrl(colecao)}${sufixo}`);
    if (r.status !== 200) throw new Error(`A leitura de ${colecao} falhou: HTTP ${r.status}.`);
    for (const d of (r.json?.documents ?? []) as { name: string; fields?: CamposRest; updateTime: string }[]) {
      const id = caminhoRelativo(d.name).slice(colecao.length + 1);
      docs.set(id, { dados: decodificarCampos(d.fields), fields: d.fields ?? {}, updateTime: d.updateTime });
    }
    pagina = r.json?.nextPageToken ?? '';
  } while (pagina);
  return docs;
}

const lista = (m: ReadonlyMap<string, DocLido>) => [...m].map(([id, d]) => ({ id, dados: d.dados }));
const instanteDe = (d: Documento | undefined, campo: string): number => {
  const v = d?.[campo] as { ms?: () => number } | undefined;
  return typeof v?.ms === 'function' ? v.ms() : 0;
};

/** Recusa uma segunda reversão da mesma virada (registro `REVERSAO` não desfeito, depois da última M012). */
function exigirPrimeiraReversao(registros: ReadonlyMap<string, DocLido>, empresaId: string): void {
  const daEmpresa = [...registros.values()].map((r) => r.dados).filter((d) => d['empresaId'] === empresaId);
  const virada = Math.max(
    0,
    ...daEmpresa
      .filter((d) => d['migracao'] === 'M012' && ['aplicada', 'verificada'].includes(String(d['status'])))
      .map((d) => instanteDe(d, 'executadaEm')),
  );
  if (!virada) recusar(`A empresa ${empresaId} não tem a M012 aplicada neste ambiente: não há virada para reverter.`);
  const anterior = daEmpresa.find(
    (d) => d['migracao'] === REVERSAO && d['status'] !== 'desfeita' && instanteDe(d, 'executadaEm') > virada,
  );
  if (anterior)
    recusar(
      `Esta virada já foi revertida (situação "${String(anterior['status'])}"). Rodar de novo somaria os movimentos ` +
        'outra vez: desfaça a reversão anterior (--desfazer <pasta>) antes.',
    );
}

async function reverter(argumentos: string[]): Promise<number> {
  const { values: op } = parseArgs({
    args: argumentos,
    options: {
      env: { type: 'string', default: 'emulator' },
      empresa: { type: 'string' },
      apply: { type: 'boolean', default: false },
      confirmar: { type: 'string' },
      'backup-antes': { type: 'string' },
      desfazer: { type: 'string' },
    },
  });
  const ambiente = op.env as Ambiente;
  if (!AMBIENTES.includes(ambiente)) recusar('--env aceita "emulator", "hml" ou "prod".');
  if (!op.empresa) recusar('Informe a empresa: --empresa <empresaId>.');
  if (op.desfazer && op.apply) recusar('--desfazer não se combina com --apply.');
  const empresa = configDaEmpresa(op.empresa);
  const backupAntes = ambiente === 'prod' ? conferirBackupAntes(op['backup-antes'], recusar) : null;
  const destino = await abrirDestino(ambiente);
  if (op.desfazer) return desfazerExecucao({ destino, pasta: op.desfazer, backupAntes, confirmar: op.confirmar });

  // 1. Leitura: a raiz, os dados v2 da empresa e os registros das migrações.
  const { v2, raiz } = caminhosDaEmpresa(empresa.empresaId, empresa.lojaId);
  const registros = await lerColecao(destino, v2.colecao('global/Migracoes'));
  exigirPrimeiraReversao(registros, empresa.empresaId);
  const colecoesDaRaiz = { vendas: raiz.colecao('loja/Vendas'), produtos: raiz.colecao('empresa/Produtos') };
  const raizVendas = await lerColecao(destino, colecoesDaRaiz.vendas);
  const raizProdutos = await lerColecao(destino, colecoesDaRaiz.produtos);
  const raizDepositos = await lerColecao(destino, raiz.colecao('empresa/Depositos'));
  const vendasV2 = await lerColecao(destino, v2.colecao('loja/Vendas'));
  const custosDasVendas = await lerColecao(destino, v2.colecao('loja/VendasCustos'));
  const custosDosProdutos = await lerColecao(destino, v2.colecao('empresa/ProdutosCustos'));
  const movimentosV2 = await lerColecao(destino, v2.colecao('empresa/MovimentosEstoque'));
  const contas =
    ambiente === 'emulator' ? await lerContasDoEmulador() : await lerContasDaNuvem(destino.ler, destino.projeto);
  const emails = new Map(contas.filter((c) => c.email).map((c) => [c.localId, String(c.email)]));

  const agora = new Date();
  const carimbo = agora
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  const execucao = `${empresa.empresaId}-${carimbo}`;
  const entrada = (em: Date, id: string): EntradaDaReversao => ({
    lojaId: empresa.lojaId,
    colecoesDaRaiz,
    raizVendas,
    raizProdutos,
    raizDepositos: lista(raizDepositos),
    vendasV2: lista(vendasV2),
    custosDasVendas: new Map([...custosDasVendas].map(([i, d]) => [i, d.dados])),
    custosDosProdutos: new Map([...custosDosProdutos].map(([i, d]) => [i, d.dados])),
    movimentosV2: lista(movimentosV2),
    emailDe: (uid) => emails.get(uid) ?? null,
    agora: instante(em),
    execucao: id,
  });
  // O código de confirmação vem do plano com um instante e uma execução fixos: a simulação e a aplicação o repetem
  // enquanto a raiz e a v2 não mudarem. O que é gravado leva o instante real.
  const deReferencia = planejarReversao(entrada(new Date(0), `${empresa.empresaId}-REFERENCIA`));
  const plano = planejarReversao(entrada(agora, execucao));
  const codigo: string = codigoDeConfirmacao({
    destino: `${destino.tipo}:${destino.raiz}`,
    origem: `reversao:${empresa.empresaId}`,
    backupAntes,
    plano: { operacoes: [...deReferencia.escritas], soNoDestino: [] },
  });
  relatarPlano(plano, destino, codigo);

  if (!op.apply) {
    console.log('\nSimulação: nada foi gravado.');
    if (ambiente !== 'emulator') console.log(`Para gravar, repita com --apply --confirmar ${codigo}.`);
    return 0;
  }
  if (ambiente !== 'emulator' && (op.confirmar ?? '').toUpperCase() !== codigo)
    recusar(`O código ${op.confirmar ?? '(nenhum)'} não confere com o desta simulação (${codigo}). Nada foi gravado.`);
  if (!plano.escritas.length) {
    console.log('Nada a gravar.');
    return 0;
  }
  return aplicar({
    ambiente,
    destino,
    plano,
    execucao,
    agora,
    backupAntes,
    empresaId: empresa.empresaId,
    v2Registro: v2.documento('global/Migracoes', `${execucao}-${REVERSAO}`),
    entrada: () => entrada(agora, execucao),
    relerVendas: () => lerColecao(destino, colecoesDaRaiz.vendas),
  });
}

function relatarPlano(plano: PlanoDaReversao, destino: Destino, codigo: string): void {
  const produtos = new Set(plano.unidades.map((u) => u.produtoId)).size;
  const soma = (sinal: number) =>
    plano.unidades.filter((u) => Math.sign(u.delta) === sinal).reduce((t, u) => t + u.delta, 0);
  console.log(`Reversão da virada em ${destino.descricao}`);
  console.log(`- vendas novas (do modelo novo): ${plano.vendasNovas.length}`);
  console.log(`- vendas antigas editadas ou canceladas no modelo novo: ${plano.vendasAlteradas.length}`);
  console.log(`- vendas antigas com versão nova, mas iguais às da raiz: ${plano.vendasIguais.length}`);
  console.log(`- movimentos de estoque do modelo novo: ${plano.movimentos}`);
  console.log(
    `- estoque: ${produtos} produto(s), ${plano.unidades.length} par(es) produto × depósito; +${soma(1)} / ${soma(-1)} un.`,
  );
  for (const u of plano.unidades.slice(0, 10))
    console.log(`    ${u.produtoId} ${u.depositoId ?? '(sem depósito)'}: ${u.delta > 0 ? '+' : ''}${u.delta}`);
  for (const a of plano.avisos) console.log(`  aviso: ${a}`);
  const exemplos = plano.escritas.slice(0, 3).map((e) => idParaExibir(e.caminho));
  console.log(
    `Total: ${plano.escritas.length} documento(s) a gravar na raiz (${Math.round((100 * plano.escritas.length) / ESCRITAS_POR_DIA_NO_SPARK)}% da cota diária de escritas do Spark)` +
      (exemplos.length ? ` (ex.: ${exemplos.join(', ')})` : '') +
      `. Código de confirmação: ${codigo}`,
  );
}

interface Aplicacao {
  readonly ambiente: Ambiente;
  readonly destino: Destino;
  readonly plano: PlanoDaReversao;
  readonly execucao: string;
  readonly agora: Date;
  readonly backupAntes: string | null;
  readonly empresaId: string;
  readonly v2Registro: string;
  readonly entrada: () => EntradaDaReversao;
  readonly relerVendas: () => Promise<Map<string, DocLido>>;
}

function registroDaReversao(a: Aplicacao, status: string, verificacao: Documento | null, versao = 1): Documento {
  const em = instante(a.agora);
  const p = a.plano;
  return {
    criadoEm: em,
    criadoPorUid: ATOR_DA_MIGRACAO,
    atualizadoEm: versao > 1 ? instante(new Date()) : em,
    atualizadoPorUid: ATOR_DA_MIGRACAO,
    versao,
    schemaVersao: SCHEMA_VERSAO_V2,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
    migracao: REVERSAO,
    empresaId: a.empresaId,
    ambiente: a.ambiente,
    executadaEm: em,
    executadaPor: ATOR_DA_MIGRACAO,
    status,
    contagens: {
      vendasNovas: p.vendasNovas.length,
      vendasAlteradas: p.vendasAlteradas.length,
      vendasIguais: p.vendasIguais.length,
      movimentos: p.movimentos,
      produtos: new Set(p.unidades.map((u) => u.produtoId)).size,
      escritas: p.escritas.length,
      avisos: p.avisos.length,
    },
    backup: a.backupAntes,
    verificacao,
  };
}

async function aplicar(a: Aplicacao): Promise<number> {
  const { destino, plano } = a;
  const nome = (caminho: string) => `projects/${destino.projeto}/databases/(default)/documents/${caminho}`;
  const registro = registroDaReversao(a, 'aplicada', null);
  const problemas = validarDocumentoV2(a.v2Registro, registro);
  if (problemas.length) throw new Error(`O registro ${a.v2Registro} não passa no esquema: ${problemas.join(' | ')}`);
  const escritaDoRegistro = {
    update: { name: nome(a.v2Registro), fields: codificarCampos(registro) },
    currentDocument: { exists: false },
  };
  const escritas = plano.escritas.map((e) => ({
    update: { name: nome(e.caminho), fields: e.fields },
    currentDocument: e.acao === 'criar' ? { exists: false } : { updateTime: e.updateTime as string },
  }));
  const porNome = new Map(plano.escritas.map((e) => [nome(e.caminho), e]));
  const antes = new Map<string, CamposRest>();
  for (const e of plano.escritas) {
    if (e.acao !== 'sobrescrever') continue;
    const id = e.caminho.slice(e.caminho.lastIndexOf('/') + 1);
    const doc = e.tipo === 'venda' ? a.entrada().raizVendas.get(id) : a.entrada().raizProdutos.get(id);
    if (doc) antes.set(e.caminho, doc.fields);
  }

  // O registro vai no primeiro lote: se ele passar, a reversão fica marcada, e uma segunda é recusada.
  const lotes = emLotes([escritaDoRegistro, ...escritas], LIMITE_DO_LOTE_DA_MIGRACAO);
  const permitidos = new Set([escritaDoRegistro, ...escritas].map((w) => w.update.name));
  const pasta = pastaDoDesfazer(a.ambiente, `${a.execucao}-reversao`);
  const itens: ItemDoDesfazer[] = [];
  const arquivo = () => ({
    execucao: `${a.execucao}-${REVERSAO}`,
    ambiente: a.ambiente,
    destino: `${destino.tipo}:${destino.raiz}`,
    empresaId: a.empresaId,
    migracoes: [REVERSAO],
    registros: [a.v2Registro],
    itens,
  });
  const caminhoDoArquivo = gravarArquivoDoDesfazer(pasta, arquivo());
  let registroEm = '';
  let falha: string | null = null;
  for (const [i, lote] of lotes.entries()) {
    const r = await destino.gravar(lote, permitidos);
    if (r.status !== 200) {
      falha = `O lote ${i + 1} de ${lotes.length} foi recusado (HTTP ${r.status} ${r.json?.error?.status ?? ''}); lotes gravados antes dele: ${i}.`;
      break;
    }
    lote.forEach((w: { update: { name: string } }, n: number) => {
      const updateTime = r.json?.writeResults?.[n]?.updateTime as string | undefined;
      if (!updateTime) return;
      if (w.update.name === escritaDoRegistro.update.name) {
        registroEm = updateTime;
        return;
      }
      const e = porNome.get(w.update.name);
      if (!e) return;
      itens.push(
        e.acao === 'criar'
          ? { caminho: e.caminho, acao: 'apagar', updateTime }
          : { caminho: e.caminho, acao: 'restaurar', updateTime, fields: antes.get(e.caminho) ?? {} },
      );
    });
    gravarArquivoDoDesfazer(pasta, arquivo());
    console.log(`Lote ${i + 1} de ${lotes.length}: ${lote.length} documento(s) gravado(s).`);
  }
  console.log(`Arquivo de desfazer: ${caminhoDoArquivo} (${itens.length} documento(s)).`);

  // Verificação: cada documento gravado é o do plano, e nenhuma venda ficou diferente da v2.
  let verificacao: Documento | null = null;
  if (!falha) {
    const vendas = await a.relerVendas();
    const diferentes = plano.escritas
      .filter((e) => e.tipo === 'venda')
      .filter((e) => {
        const lido = vendas.get(e.caminho.slice(e.caminho.lastIndexOf('/') + 1));
        return !lido || !mesmoDocumento(lido.dados, decodificarCampos(e.fields));
      }).length;
    const replanejado = planejarReversao({ ...a.entrada(), raizVendas: vendas, movimentosV2: [] });
    const pendentes = replanejado.vendasNovas.length + replanejado.vendasAlteradas.length;
    const estoque = replanejado.unidades.length;
    verificacao = {
      ok: diferentes === 0 && pendentes === 0 && estoque === 0,
      vendasDiferentes: diferentes,
      vendasPendentes: pendentes,
      estoquePendente: estoque,
    };
    console.log('\nVerificação:');
    console.log(`- vendas gravadas diferentes do plano: ${diferentes}`);
    console.log(
      `- vendas ainda diferentes da v2 (replanejamento): ${pendentes}; diferenças de estoque das vendas: ${estoque}`,
    );
    console.log(verificacao['ok'] ? 'Verificação: ok.' : 'Verificação: FALHOU.');
  }
  if (registroEm) {
    const status = falha ? 'falhou' : verificacao?.['ok'] ? 'verificada' : 'falhou';
    const atualizado = registroDaReversao(a, status, verificacao, 2);
    const r = await destino.gravar(
      [
        {
          update: { name: nome(a.v2Registro), fields: codificarCampos(atualizado) },
          currentDocument: { updateTime: registroEm },
        },
      ],
      new Set([nome(a.v2Registro)]),
    );
    if (r.status !== 200) throw new Error(`O registro ${a.v2Registro} não foi atualizado: HTTP ${r.status}.`);
    console.log(`Registro: ${a.v2Registro}, situação "${status}".`);
  }
  if (falha) recusar(`${falha} Para voltar ao estado anterior: --desfazer ${pasta}.`);
  return verificacao?.['ok'] ? 0 : 1;
}
