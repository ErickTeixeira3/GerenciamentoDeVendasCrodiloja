// Base da gravação v2 (F6-T02.a; D-69, D-74, D-75; plano §5.1 e §5.2): implementa as portas de
// `aplicacao/documentosV2.ts` sobre a Unidade de Trabalho. Cada repositório v2 de um módulo é criado com a chave da
// coleção e o nome da entidade; a raiz de composição dá a chave da `Auditoria` e a loja da sessão. Os documentos
// gravados seguem os esquemas do manifesto (testado em `repositorioBaseV2.test.ts`).
import { alteracoesEntre, alteracoesQueCabem, idDaAuditoria } from '../dominio/auditoria';
import {
  gravarNoLote,
  type AutoriaV2,
  type ContadoresV2,
  type DeltasDoContador,
  type EntidadesV2,
  type GravacaoV2,
  type RegistrosV2,
} from '../aplicacao/documentosV2';
import type { GeradorDeId } from '../aplicacao/portas';
import { erroApp } from '../dominio/erros';
import { horaDoServidor, incremento, type Alvo, type Dados, type Escritas } from '../aplicacao/unidadeDeTrabalho';
import { DOCUMENTO_DE_VERSAO_NOVA, ehDeVersaoNova } from './documentoDeVersaoNova';
import type { Leitor } from './leitura';

/** Grava um lote e espera a confirmação do servidor: o `gravarNoLote` da aplicação, com o nome de sempre na infra. */
export const gravarEConfirmar = gravarNoLote;

/** A versão do formato que o app grava (D-64). */
export const SCHEMA_VERSAO_GRAVADA = 2;

/** A versão gravada num documento versionado (um inteiro a partir de 1), ou `null` sem documento ou sem versão válida. */
export function versaoGravadaDe(dados: Dados | null | undefined): number | null {
  const versao = dados?.['versao'];
  return typeof versao === 'number' && Number.isInteger(versao) && versao >= 1 ? versao : null;
}

export interface ContextoDaGravacaoV2 {
  readonly leitor: Leitor;
  readonly geradorDeId: GeradorDeId;
  /** A conta que grava. */
  readonly uid: () => string;
  readonly appVersao: string;
  /** Chave da coleção `Auditoria` da empresa (`empresa/Auditoria`), dada pela raiz de composição. */
  readonly auditoria: string;
  /** Quem grava, na auditoria (padrão `app`): o script de empresas usa o mesmo caso de uso (F11-T07.b, E-17). */
  readonly origem?: 'app' | 'script';
}

export interface OpcoesDaEntidadeV2 {
  /** Nome da entidade na auditoria (`Produto`, `Venda`…). */
  readonly entidade: string;
  /** Entidade versionada (D-75): grava `Versoes/{versao}` a cada escrita. */
  readonly versionada: boolean;
  /** A loja da auditoria: a da sessão nos dados de loja, `null` nos da empresa. */
  readonly lojaId: string | null;
  /** Coleção declarada por documento (`loja/Configuracoes/formasPagamento`): o alvo não leva id; o `id` só nomeia a auditoria. */
  readonly porDocumento?: boolean;
}

const METADADOS = [
  'criadoEm',
  'criadoPorUid',
  'atualizadoEm',
  'atualizadoPorUid',
  'versao',
  'schemaVersao',
  'excluido',
  'excluidoEm',
  'excluidoPorUid',
];

export function criarEntidadesV2(colecao: string, ctx: ContextoDaGravacaoV2, opcoes: OpcoesDaEntidadeV2): EntidadesV2 {
  const alvo = (id: string): Alvo => (opcoes.porDocumento ? { colecao } : { colecao, id });

  const auditar = (escritas: Escritas, id: string, versao: number, autoria: AutoriaV2, alteracoes: Dados | null) => {
    const auditoriaId = idDaAuditoria(opcoes.entidade, id, versao);
    escritas.criar(
      { colecao: ctx.auditoria, id: auditoriaId },
      {
        uid: ctx.uid(),
        em: horaDoServidor(),
        schemaVersao: SCHEMA_VERSAO_GRAVADA,
        entidade: opcoes.entidade,
        entidadeId: id,
        lojaId: opcoes.lojaId,
        acao: autoria.acao,
        evento: autoria.evento ?? null,
        versao,
        appVersao: ctx.appVersao,
        origem: ctx.origem ?? 'app',
        resumo: autoria.resumo ?? (alteracoes === null && versao > 1 ? 'alterações grandes demais' : ''),
        alteracoes,
        estoqueDelta: autoria.estoqueDelta ?? null,
        dia: autoria.dia ?? null,
      },
    );
    return auditoriaId;
  };

  const versaoDe = (anterior: Dados): number => {
    const versao = anterior['versao'];
    if (typeof versao !== 'number' || !Number.isInteger(versao) || versao < 1) {
      throw new Error(`${opcoes.entidade}: documento anterior sem versão válida (${String(versao)})`);
    }
    return versao;
  };

  const editar = (escritas: Escritas, id: string, anterior: Dados, campos: Dados, autoria: AutoriaV2): GravacaoV2 => {
    for (const campo of Object.keys(campos)) {
      if (METADADOS.includes(campo) && !campo.startsWith('excluido')) {
        throw new Error(`${opcoes.entidade}: o metadado ${campo} é da base, não do caso de uso`);
      }
    }
    if (ehDeVersaoNova(anterior))
      throw erroApp(DOCUMENTO_DE_VERSAO_NOVA, { detalhes: { ...alvo(id), schemaVersao: anterior['schemaVersao'] } });
    const versao = versaoDe(anterior) + 1;
    const metadados = { atualizadoEm: horaDoServidor(), atualizadoPorUid: ctx.uid(), versao };
    escritas.atualizarParcial(alvo(id), { ...campos, ...metadados });
    if (opcoes.versionada) {
      escritas.criar({ ...alvo(id), versao }, { ...anterior, ...campos, ...metadados, vigenteDesde: horaDoServidor() });
    }
    const alteracoes = alteracoesQueCabem(alteracoesEntre(anterior, campos));
    return { id, versao, auditoriaId: auditar(escritas, id, versao, autoria, alteracoes) };
  };

  return {
    alvo,
    lerDoCache: (id) => ctx.leitor.lerDoCache(alvo(id)),
    criar(escritas, dados, autoria, idDado) {
      const id = idDado ?? ctx.geradorDeId.novoId();
      const uid = ctx.uid();
      const documento = {
        ...dados,
        criadoEm: horaDoServidor(),
        criadoPorUid: uid,
        atualizadoEm: horaDoServidor(),
        atualizadoPorUid: uid,
        versao: 1,
        schemaVersao: SCHEMA_VERSAO_GRAVADA,
        excluido: false,
        excluidoEm: null,
        excluidoPorUid: null,
      };
      escritas.criar(alvo(id), documento);
      if (opcoes.versionada)
        escritas.criar({ ...alvo(id), versao: 1 }, { ...documento, vigenteDesde: horaDoServidor() });
      return { id, versao: 1, auditoriaId: auditar(escritas, id, 1, autoria, autoria.alteracoesIniciais ?? null) };
    },
    editar,
    excluir: (escritas, id, anterior, autoria, campos = {}) =>
      editar(
        escritas,
        id,
        anterior,
        { ...campos, excluido: true, excluidoEm: horaDoServidor(), excluidoPorUid: ctx.uid() },
        autoria,
      ),
  };
}

export function criarRegistrosV2(colecao: string, ctx: Pick<ContextoDaGravacaoV2, 'geradorDeId' | 'uid'>): RegistrosV2 {
  return {
    registrar(escritas, dados, idDado) {
      const id = idDado ?? ctx.geradorDeId.novoId();
      escritas.criar(
        { colecao, id },
        { ...dados, uid: ctx.uid(), em: horaDoServidor(), schemaVersao: SCHEMA_VERSAO_GRAVADA },
      );
      return id;
    },
  };
}

const comoIncrementos = (deltas: DeltasDoContador): Dados =>
  Object.fromEntries(
    Object.entries(deltas).map(([campo, valor]) => [
      campo,
      typeof valor === 'number' ? incremento(valor) : comoIncrementos(valor),
    ]),
  );

/** `schemaVersao`: a do formato da coleção, quando ela já passou da gravada por padrão (os resumos, F11-T06). */
export function criarContadoresV2(colecao: string, schemaVersao: number = SCHEMA_VERSAO_GRAVADA): ContadoresV2 {
  return {
    incrementar(escritas, id, deltas, ultimaOperacao, extras = {}) {
      escritas.mesclar(id === undefined ? { colecao } : { colecao, id }, {
        ...extras,
        ...comoIncrementos(deltas),
        atualizadoEm: horaDoServidor(),
        ultimaOperacao,
        schemaVersao,
      });
    },
  };
}
