// Os documentos de uma empresa nova, para os scripts (F8-T09; F11-T07.b, AF-09; F15-T02.c): a mesma criação do app
// (`criarCriadorDeEmpresaV2` e o `criarLoja` da tela da empresa, com os inicializadores dos módulos, D-73), rodada num
// banco em memória. O `admin:empresa` grava o resultado num commit só, com `exists: false` em cada documento: ou a
// empresa inteira é criada, ou nada. A semente usa o mesmo caminho para a empresa fictícia (`scripts/seed/`).
import { COLECOES_DECLARADAS, MODULOS_DE_DADOS } from '@app/modulos';
import { criarCriadorDeEmpresaV2, criarRepositorioDaEmpresaV2 } from '@modulos/empresa/publico/infra';
import { SEM_LIMITES } from '@plataforma/aplicacao/limites';
import { PLANO_INTERNO, type PlanoDef } from '@plataforma/assinatura/assinatura';
import { ehIdDeDocumento } from '@plataforma/dominio/ids';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DOS_ALERTAS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';
import { criarInicializadores } from '@plataforma/registros/inicializadores';

const CHAVES_DA_EMPRESA = {
  empresas: chaveDaColecao(COLECAO_DE_EMPRESAS),
  lojas: chaveDaColecao(COLECAO_DE_LOJAS),
  membros: chaveDaColecao(COLECAO_DE_MEMBROS),
  usoAtual: chaveDaColecao(COLECAO_DO_USO_ATUAL),
  usoDoMes: chaveDaColecao(COLECAO_DO_USO_DO_MES),
  alertas: chaveDaColecao(COLECAO_DOS_ALERTAS),
  auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
};
const FUSO_DA_LOJA = 'America/Sao_Paulo';

export interface EmpresaNova {
  readonly empresaId: string;
  readonly nome: string;
  readonly titularUid: string;
  readonly titularNome: string;
  readonly lojaId: string;
  readonly nomeDaLoja: string;
  /** Mais lojas, depois da primeira, pelo `criarLoja` do app. */
  readonly outrasLojas?: readonly { readonly lojaId: string; readonly nome: string }[];
}

function valorParaRest(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(valorParaRest) } };
  return { mapValue: { fields: documentoParaRest(v as Record<string, unknown>) } };
}

export function documentoParaRest(dados: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(dados).map(([k, v]) => [k, valorParaRest(v)]));
}

/** Os documentos v2 iniciais da empresa, com a loja (ou as lojas), o titular, o uso, a auditoria e as configurações. */
export async function planejarCriacaoDeEmpresa(
  nova: EmpresaNova,
  plano: PlanoDef = PLANO_INTERNO,
  agora = new Date(),
  autorUid = 'script-admin',
): Promise<{ readonly caminho: string; readonly dados: Record<string, unknown> }[]> {
  if (!ehIdDeDocumento(nova.empresaId) || !ehIdDeDocumento(nova.lojaId)) {
    throw new Error('empresaId ou lojaId inválido.');
  }
  const relogio = { agora: () => agora };
  const banco = criarBancoEmMemoria(relogio);
  const inicializadores = criarInicializadores();
  for (const m of MODULOS_DE_DADOS) {
    for (const [i, init] of (m.inicializadores ?? []).entries())
      inicializadores.registrar(`${m.id}.${init.escopo}.${i}`, init);
  }
  inicializadores.congelar();
  let sequencia = 0;
  const fonteDeDados = criarFonteEmMemoria(banco, criarRegistroDeColecoes(COLECOES_DECLARADAS));
  const gravacao = {
    geradorDeId: { novoId: () => `script-${++sequencia}` },
    relogio,
    uid: () => autorUid,
    appVersao: 'script-admin',
    origem: 'script' as const,
  };
  const criarContadorDeUso = (fusoHorario?: string) =>
    criarContadorDeUsoV2({
      usoAtual: criarContadoresV2(CHAVES_DA_EMPRESA.usoAtual),
      usoDoMes: criarContadoresV2(CHAVES_DA_EMPRESA.usoDoMes),
      ...(fusoHorario === undefined ? {} : { fusoHorario }),
    });
  const criador = criarCriadorDeEmpresaV2({
    ...gravacao,
    fonteDeDados,
    chaves: CHAVES_DA_EMPRESA,
    inicializadores,
    criarContadorDeUso,
  });
  const criada = await criador.criarEmpresa(nova, 'interno', plano, 1);
  if (!criada.ok) throw new Error(`Criação recusada: ${criada.erro.codigo}`);

  const { empresaId, lojaId } = criada.valor;
  const { leitor, unidadeDeTrabalho } = fonteDeDados.abrirSessao({ empresaId, lojaId });
  const daEmpresa = criarRepositorioDaEmpresaV2(
    {
      ...gravacao,
      leitor,
      unidadeDeTrabalho,
      auditoria: CHAVES_DA_EMPRESA.auditoria,
      empresaId,
      lojaId,
      contadorDeUso: criarContadorDeUso(),
      limites: SEM_LIMITES,
    },
    {
      fonteDeDados,
      chaves: CHAVES_DA_EMPRESA,
      declaracoes: COLECOES_DECLARADAS,
      inicializadores,
      fusoHorario: FUSO_DA_LOJA,
    },
  );
  for (const loja of nova.outrasLojas ?? []) {
    const r = await daEmpresa.criarLoja(loja);
    if (!r.ok) throw new Error(`Loja ${loja.lojaId} recusada: ${r.erro.codigo}`);
  }
  return banco.caminhos().map((caminho) => ({ caminho, dados: banco.ler(caminho) ?? {} }));
}
