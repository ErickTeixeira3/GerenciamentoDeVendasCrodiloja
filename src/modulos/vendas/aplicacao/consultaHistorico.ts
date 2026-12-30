// Portas de consulta paginada do histórico de vendas (F9-T02; D-72). Desde a F13-T06 (AF-25), a consulta entrega a
// venda v2 listada (`VendaListada`), e não o objeto no formato da tela de hoje. Desde a F15-T05.c (AF-62, AF-63), a
// primeira página é sempre ouvida, também com filtros combinados, e as consultas falham sem rede.
import type { VendaListada } from '../dominio/historicoV2';

export interface FiltroDeConsultaDeVendas {
  readonly origemId: string;
  readonly inicio: string;
  readonly fim: string;
  readonly categorias: readonly string[];
  readonly colecoes: readonly string[];
  /**
   * A consulta por edição (E-25, D-60), preparada (F14-T06, AF-32): só as vendas da edição. Nenhuma tela a usa até as
   * edições existirem.
   */
  readonly edicaoId?: string | null;
  readonly validos?: {
    readonly categorias: ReadonlySet<string>;
    readonly colecoes: ReadonlySet<string>;
  };
}

export interface PaginaDeVendas {
  readonly vendas: readonly VendaListada[];
  readonly proximoCursor: unknown | null;
  readonly temMais: boolean;
  /**
   * A página saiu do período inteiro ouvido, filtrado no aparelho (filtros combinados): os indicadores do filtro vêm das
   * mesmas vendas (`listarParaCalculo` com `doAparelho`), e a tela os refaz com ela.
   */
  readonly doPeriodoOuvido?: boolean;
}

export interface FonteDeHistoricoPaginado {
  /** Uma página avulsa: a seguinte, pelo cursor da anterior. */
  buscarPagina(
    filtro: FiltroDeConsultaDeVendas,
    opcoes?: { readonly limite?: number; readonly cursor?: unknown | null },
  ): Promise<PaginaDeVendas>;
  /**
   * Ouve a primeira página do filtro (F14-T04.d, AF-50): uma venda, edição ou cancelamento noutro aparelho chega sem
   * reler a página. Com um filtro que o banco não resolve sozinho (origem com categoria, por exemplo), ouve as vendas do
   * período e filtra no aparelho (F15-T05.c, AF-63). Sem rede e sem nenhuma venda no aparelho, falha com o motivo.
   */
  ouvirPrimeiraPagina(
    filtro: FiltroDeConsultaDeVendas,
    aoMudar: (pagina: PaginaDeVendas) => void,
    aoFalhar: (erro: unknown) => void,
  ): () => void;
  contar(filtro: FiltroDeConsultaDeVendas): Promise<number>;
  /**
   * As vendas do filtro, todas. Se o período está sendo ouvido (filtros combinados), saem dele, sem o reler: com
   * `doAparelho`, do que a tela mostra agora; sem, só quando ele está em dia com o servidor.
   */
  listarParaCalculo(
    filtro: FiltroDeConsultaDeVendas,
    opcoes: { readonly veCusto: boolean; readonly doAparelho?: boolean },
  ): Promise<readonly VendaListada[]>;
}
