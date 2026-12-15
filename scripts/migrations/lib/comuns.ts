// Peças comuns das migrações (F6-T04; plano §5.1, §6.2 e §6.3; D-64, D-74, D-75): metadados v2, a versão 1 das
// entidades versionadas, a auditoria `{Entidade}-{id}-1` de cada entidade migrada e o resultado de cada migração.
import { normalizarParaBusca } from '@plataforma/dominio/texto';
import { SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { caminhoDaVersao } from '../../modelo/caminhosV2';
import { TODOS_OS_ESQUEMAS } from '../../modelo/manifestos';
import type { ContextoDaMigracao } from './contexto';
import { Instante, Referencia, type Documento, type Simples } from './valores';

/** UID com que as migrações gravam o que não tem autor conhecido (e o autor das auditorias da migração). */
export const ATOR_DA_MIGRACAO = 'migracao';

export interface DocV2 {
  readonly caminho: string;
  readonly dados: Documento;
}

/** Claim de uma conta do Auth (M002: `plataformaAdmin`). */
export interface ClaimAGravar {
  readonly uid: string;
  readonly claims: Readonly<Record<string, unknown>>;
}

/** Uma contagem da raiz contra a da empresa (plano §6.2, `--verify`). */
export interface ContagemRaizEmpresa {
  readonly rotulo: string;
  readonly raiz: number;
  readonly empresa: number;
  /** A coleção v2 contada, para o `--verify` recontar no destino (sem as subcoleções). */
  readonly colecao?: string;
}

export interface ResultadoDaMigracao {
  readonly documentos: readonly DocV2[];
  readonly avisos: readonly string[];
  readonly claims?: readonly ClaimAGravar[];
  readonly contagens?: readonly ContagemRaizEmpresa[];
}

export interface Migracao {
  readonly id: string;
  readonly descricao: string;
  readonly dependeDe: readonly string[];
  gerar(ctx: ContextoDaMigracao): ResultadoDaMigracao;
}

/**
 * Nome da entidade na auditoria, pela chave da coleção (`{Entidade}-{id}-{versao}`, plano §5.1). Os mesmos nomes que o
 * app grava (R-0133; a tabela fica em `docs/refatoracao/03-modelo-dados-v2.md`, Auditoria).
 */
export const ENTIDADES: Readonly<Record<string, string>> = {
  'global/Empresas': 'Empresa',
  'empresa/Lojas': 'Loja',
  'empresa/Membros': 'Membro',
  'empresa/Configuracoes/alertas': 'ConfiguracaoDeAlertas',
  'empresa/Categorias': 'Categoria',
  'empresa/Colecoes': 'Colecao',
  'empresa/Produtos': 'Produto',
  'empresa/ProdutosCustos': 'ProdutoCusto',
  'empresa/FotosProdutos': 'FotoProduto',
  'empresa/Depositos': 'Deposito',
  'empresa/Promocoes': 'Promocao',
  'loja/Configuracoes/estoque': 'ConfiguracaoEstoque',
  'loja/Configuracoes/formasPagamento': 'FormasPagamento',
  'loja/Origens': 'Origem',
  'loja/RegrasPreco': 'RegraPreco',
  'loja/Vendas': 'Venda',
};

export const AUDITORIA = 'empresa/Auditoria';

/** O valor é um instante gravado? */
export const ehInstante = (v: unknown): v is Instante => v instanceof Instante;

/** Id de uma referência v1: DocumentReference, texto ou nada. */
export function idDeReferencia(v: unknown): string | null {
  if (v instanceof Referencia) return v.id || null;
  if (typeof v === 'string' && v.trim()) return v.trim();
  return null;
}

/** Texto de um campo v1 (`nome`, senão `Nome`…), sem espaços nas pontas; vazio se não houver. */
export function textoV1(...valores: unknown[]): string {
  for (const v of valores) if (typeof v === 'string' && v.trim()) return v.trim();
  return '';
}

/** Nome para um campo `NOME` (1 a 200 caracteres): o texto, cortado em 200, ou o padrão. */
export const nomeV2 = (padrao: string, ...valores: unknown[]): string => (textoV1(...valores) || padrao).slice(0, 200);

/** `nomeBusca` (plano §5.2): minúsculas e sem acentos, até 200 caracteres. */
export const nomeBusca = (nome: string): string => normalizarParaBusca(nome).slice(0, 200);

export interface OrigemDosMetadados {
  readonly criadoEm?: Simples | undefined;
  readonly criadoPor?: Simples | undefined;
  readonly atualizadoEm?: Simples | undefined;
  readonly atualizadoPor?: Simples | undefined;
}

/** Metadados v2 (plano §5.1) a partir dos campos v1: datas e autores originais, quando há; senão, a migração. */
export function metadadosMigrados(ctx: ContextoDaMigracao, o: OrigemDosMetadados, versao = 1): Documento {
  const criadoEm = ehInstante(o.criadoEm) ? o.criadoEm : ctx.raiz.lidaEm;
  const atualizadoEm = ehInstante(o.atualizadoEm) ? o.atualizadoEm : criadoEm;
  const criadoPorUid = ctx.uidDe(o.criadoPor) ?? ATOR_DA_MIGRACAO;
  return {
    criadoEm,
    criadoPorUid,
    atualizadoEm,
    atualizadoPorUid: ctx.uidDe(o.atualizadoPor) ?? criadoPorUid,
    versao,
    schemaVersao: SCHEMA_VERSAO_V2,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
  };
}

const lojaDaChave = (ctx: ContextoDaMigracao, chave: string): string | null =>
  chave.startsWith('loja/') ? ctx.empresa.lojaId : null;

/** Caminho v2 de um documento (global, da empresa ou da loja). */
export function caminhoV2(ctx: ContextoDaMigracao, chave: string, id?: string): string {
  if (chave === 'global/Empresas') return ctx.v2.documento(chave, id ?? ctx.empresa.empresaId);
  // Declarada por documento (`escopo/Nome/documento`): o id já está na chave.
  return chave.split('/').length === 3 ? ctx.v2.documento(chave) : ctx.v2.documento(chave, id);
}

/** Id da entidade na auditoria: o do documento, ou o da loja numa configuração da loja (um documento por loja). */
const idNaAuditoria = (ctx: ContextoDaMigracao, chave: string, id: string): string =>
  chave.split('/').length === 3 && chave.startsWith('loja/') ? ctx.empresa.lojaId : id;

export interface Auditavel {
  readonly chave: string;
  readonly id: string;
  readonly versao: number;
  readonly acao: string;
  readonly resumo: string;
  readonly em: Instante;
  readonly uid?: string;
  readonly alteracoes?: Documento | null;
}

/** `Auditoria/{Entidade}-{id}-{versao}` de uma escrita da migração (`origem: migracao`). */
export function auditoriaDaMigracao(ctx: ContextoDaMigracao, a: Auditavel): DocV2 {
  const entidade = ENTIDADES[a.chave];
  if (!entidade) throw new Error(`Sem nome de entidade na auditoria para ${a.chave}.`);
  return auditoriaDeOperacao(ctx, {
    ...a,
    entidade,
    entidadeId: idNaAuditoria(ctx, a.chave, a.id),
    lojaId: lojaDaChave(ctx, a.chave),
  });
}

export interface Operacao extends Omit<Auditavel, 'chave' | 'id'> {
  readonly entidade: string;
  readonly entidadeId: string;
  readonly lojaId: string | null;
}

/**
 * A auditoria de uma operação da migração sem entidade própria (o inventário da M008, os contadores da M016):
 * `Migracao-{id}-1`, citada no `ultimaOperacao` dos contadores (D-74).
 */
export function auditoriaDeOperacao(ctx: ContextoDaMigracao, a: Operacao): DocV2 {
  const { entidade, entidadeId } = a;
  return {
    caminho: ctx.v2.documento(AUDITORIA, `${entidade}-${entidadeId}-${a.versao}`),
    dados: {
      uid: a.uid ?? ATOR_DA_MIGRACAO,
      em: a.em,
      schemaVersao: SCHEMA_VERSAO_V2,
      entidade,
      entidadeId,
      lojaId: a.lojaId,
      acao: a.acao,
      evento: null,
      versao: a.versao,
      appVersao: null,
      origem: 'migracao',
      resumo: a.resumo.slice(0, 2000),
      alteracoes: a.alteracoes ?? null,
      estoqueDelta: null,
    },
  };
}

export const ehVersionada = (chave: string): boolean => Boolean(TODOS_OS_ESQUEMAS[chave]?.esquemaDaVersao);

export interface EntidadeMigrada {
  readonly chave: string;
  readonly id: string;
  /** Campos próprios + metadados (`metadadosMigrados`). */
  readonly dados: Documento;
  /** De onde veio, para a auditoria (`Produtos/abc`). */
  readonly origemNaRaiz: string;
}

/**
 * Os documentos de uma entidade migrada (versão 1, plano §6.2): a entidade, a `Versoes/1` (se versionada, com
 * `vigenteDesde` = criação, para o "preço da época" das vendas antigas, S-05) e a auditoria `{Entidade}-{id}-1`.
 */
export function documentosDaEntidade(ctx: ContextoDaMigracao, e: EntidadeMigrada): DocV2[] {
  const caminho = caminhoV2(ctx, e.chave, e.id);
  const saida: DocV2[] = [{ caminho, dados: e.dados }];
  if (ehVersionada(e.chave)) {
    saida.push({
      caminho: caminhoDaVersao(caminho, 1),
      dados: { ...e.dados, vigenteDesde: e.dados['criadoEm'] ?? null },
    });
  }
  if (ENTIDADES[e.chave]) {
    saida.push(
      auditoriaDaMigracao(ctx, {
        chave: e.chave,
        id: e.id,
        versao: 1,
        acao: 'MIGRACAO',
        resumo: `Migrada da raiz (${e.origemNaRaiz}).`,
        em: ctx.raiz.lidaEm,
      }),
    );
  }
  return saida;
}

/** Contagem da raiz contra a da empresa, pelos documentos gerados de uma coleção (as versões não contam). */
export function contagemDaColecao(
  ctx: ContextoDaMigracao,
  rotulo: string,
  raiz: number,
  documentos: readonly DocV2[],
  chave: string,
): ContagemRaizEmpresa {
  const colecao = ctx.v2.colecao(chave);
  const prefixo = `${colecao}/`;
  const empresa = documentos.filter(
    (d) => d.caminho.startsWith(prefixo) && !d.caminho.slice(prefixo.length).includes('/'),
  ).length;
  return { rotulo, raiz, empresa, colecao };
}
