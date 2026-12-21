// Repositório de tela sobre a gravação v2 (F6-T02; D-74, D-84; plano §4.4). Faz para os repositórios v2 dos módulos o
// que o `criarRepositorioBaseV1` faz para os v1: ouvir a coleção e gravar com confirmação do servidor, agora com os
// metadados, a versão e a auditoria da base v2 (`repositorioBaseV2.ts`). Na edição, o documento anterior vem do cache
// do aparelho (as telas já ouvem a coleção): a versão + 1 calculada no aparelho é a trava de concorrência, porque a
// auditoria `{Entidade}-{id}-{versao}` só pode ser criada uma vez (D-74). Os módulos convertem tela ↔ v2 nos próprios
// `infra/repositoriosV2.ts`, e as telas recebem o formato de hoje (D-84).
import { erroApp, falha, sucesso, type Result } from '../dominio/erros';
import type { ArmazenamentoDaSessao } from '../aplicacao/armazenamentoLocal';
import type { AutoriaV2, EntidadesV2, GravacaoV2 } from '../aplicacao/documentosV2';
import type { ContadorDeUso, Relogio } from '../aplicacao/portas';
import type { LimitesDoPlano } from '../aplicacao/limites';
import type { RegistradorDeErros } from '../aplicacao/registradorDeErros';
import {
  horaDoServidor,
  type Dados,
  type Escritas,
  type Lote,
  type UnidadeDeTrabalho,
} from '../aplicacao/unidadeDeTrabalho';
import type { AoFalhar, DocumentoLido, OrdemDaLeitura } from './leitura';
import {
  criarEntidadesV2,
  gravarEConfirmar,
  type ContextoDaGravacaoV2,
  type OpcoesDaEntidadeV2,
} from './repositorioBaseV2';
import { ouvirColecaoIncremental } from './sync/sincronizacaoIncremental';

/** O que os repositórios v2 dos módulos recebem da raiz de composição. */
export interface ContextoDoRepositorioV2 extends ContextoDaGravacaoV2 {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly relogio: Relogio;
  readonly empresaId: string;
  readonly lojaId: string;
  /** Conta os cadastros em `Uso/atual` (D-59), no mesmo lote. */
  readonly contadorDeUso: ContadorDeUso;
  /** "Cabe mais um?" antes de um cadastro com limite (R-0124). */
  readonly limites: LimitesDoPlano;
  /** Armazenamento da sessão para marca de sincronização incremental (F9-T01). */
  readonly armazenamento?: ArmazenamentoDaSessao;
  /** Os erros que não param a tela, como os da conferência da sincronização incremental (F11-T05, AF-06). */
  readonly errosApp?: RegistradorDeErros;
}

/** O documento sumiu do cache (ou nunca chegou): a tela mostra "não encontrado". */
export const DOCUMENTO_INEXISTENTE = 'documento.inexistente';

export interface OpcoesDoRepositorioDeTelaV2 extends Omit<OpcoesDaEntidadeV2, 'lojaId'> {
  /** A auditoria leva a loja da sessão (dados de loja) ou `null` (dados da empresa). */
  readonly daLoja: boolean;
  /** Sincronização incremental sobre o cache persistente (F9-T01; padrão `true`). */
  readonly incremental?: boolean;
}

export function criarRepositorioDeTelaV2(
  colecao: string,
  ctx: ContextoDoRepositorioV2,
  opcoes: OpcoesDoRepositorioDeTelaV2,
) {
  const entidades: EntidadesV2 = criarEntidadesV2(colecao, ctx, {
    entidade: opcoes.entidade,
    versionada: opcoes.versionada,
    lojaId: opcoes.daLoja ? ctx.lojaId : null,
    ...(opcoes.porDocumento ? { porDocumento: true } : {}),
  });

  /** Lê o anterior do cache e grava a edição montada sobre ele, com confirmação do servidor. */
  async function editarComAnterior(
    id: string,
    montar: (lote: Lote, anterior: Dados) => GravacaoV2 | void,
  ): Promise<Result<void>> {
    const anterior = await entidades.lerDoCache(id);
    if (!anterior) return falha(erroApp(DOCUMENTO_INEXISTENTE, { detalhes: { colecao, id } }));
    return gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
      montar(lote, anterior);
    });
  }

  return {
    colecao,
    entidades,
    alvo: entidades.alvo,
    lerDoCache: entidades.lerDoCache,

    ouvirDocumentos(
      aoMudar: (documentos: readonly DocumentoLido[]) => void,
      aoFalhar: AoFalhar,
      ordem: OrdemDaLeitura | null = null,
    ): () => void {
      if (opcoes.incremental !== false && ctx.armazenamento) {
        return ouvirColecaoIncremental(
          {
            leitor: ctx.leitor,
            armazenamento: ctx.armazenamento,
            relogio: ctx.relogio,
            chave: colecao,
            ordem,
            registrarErro: (erro) =>
              void ctx.errosApp?.registrar(erro, {
                empresaId: ctx.empresaId,
                lojaId: ctx.lojaId,
                contexto: { tipo: 'sync.incremental', colecao },
              }),
          },
          aoMudar,
          aoFalhar,
        );
      }
      return ctx.leitor.ouvirColecao(colecao, ordem, aoMudar, aoFalhar);
    },

    /** Cria com confirmação do servidor; `extras` acrescenta escritas ao mesmo lote (contadores, outros documentos). */
    async criar(
      dados: Dados,
      autoria: AutoriaV2,
      opcoesDaCriacao: { readonly id?: string; readonly extras?: (lote: Escritas, gravacao: GravacaoV2) => void } = {},
    ): Promise<Result<{ readonly id: string }>> {
      let id = '';
      const r = await gravarEConfirmar(ctx.unidadeDeTrabalho, (lote) => {
        const gravacao = entidades.criar(lote, dados, autoria, opcoesDaCriacao.id);
        id = gravacao.id;
        opcoesDaCriacao.extras?.(lote, gravacao);
      });
      return r.ok ? sucesso({ id }) : r;
    },

    atualizar(
      id: string,
      campos: Dados | ((anterior: Dados) => Dados),
      autoria: AutoriaV2,
      extras?: (lote: Escritas, gravacao: GravacaoV2, anterior: Dados) => void,
    ): Promise<Result<void>> {
      return editarComAnterior(id, (lote, anterior) => {
        const gravacao = entidades.editar(
          lote,
          id,
          anterior,
          typeof campos === 'function' ? campos(anterior) : campos,
          autoria,
        );
        extras?.(lote, gravacao, anterior);
      });
    },

    /** Exclusão lógica (AGENTS.md §2.10); `campos` muda junto (a regra e a promoção também saem de `ativo`). */
    excluir(
      id: string,
      autoria: AutoriaV2,
      extras?: (lote: Escritas, gravacao: GravacaoV2, anterior: Dados) => void,
      campos: Dados = {},
    ): Promise<Result<void>> {
      return editarComAnterior(id, (lote, anterior) => {
        const exclusao = { ...campos, excluido: true, excluidoEm: horaDoServidor(), excluidoPorUid: ctx.uid() };
        const gravacao = entidades.editar(lote, id, anterior, exclusao, autoria);
        extras?.(lote, gravacao, anterior);
      });
    },

    restaurar(id: string, autoria: AutoriaV2, extras?: (lote: Escritas, gravacao: GravacaoV2) => void) {
      return editarComAnterior(id, (lote, anterior) => {
        const gravacao = entidades.editar(
          lote,
          id,
          anterior,
          { excluido: false, excluidoEm: null, excluidoPorUid: null },
          autoria,
        );
        extras?.(lote, gravacao);
      });
    },
  };
}
