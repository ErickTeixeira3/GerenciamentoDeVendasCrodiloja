// Portas de consulta paginada do histórico de vendas (F9-T02; D-72). Desde a F13-T06 (AF-25), a consulta entrega a
// venda v2 listada (`VendaListada`), e não o objeto no formato da tela de hoje.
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
}

export interface FonteDeHistoricoPaginado {
  buscarPagina(
    filtro: FiltroDeConsultaDeVendas,
    opcoes?: { readonly limite?: number; readonly cursor?: unknown | null },
  ): Promise<PaginaDeVendas>;
  /**
   * Ouve a primeira página do filtro (F14-T04.d, AF-50): uma venda, edição ou cancelamento noutro aparelho chega sem
   * reler a página. Devolve `null` quando o filtro precisa de um filtro local (origem com categoria, por exemplo): aí
   * a tela relê a página a cada mudança nos resumos, como antes.
   */
  ouvirPrimeiraPagina?(
    filtro: FiltroDeConsultaDeVendas,
    aoMudar: (pagina: PaginaDeVendas) => void,
    aoFalhar: (erro: unknown) => void,
  ): (() => void) | null;
  contar(filtro: FiltroDeConsultaDeVendas): Promise<number>;
  listarParaCalculo(
    filtro: FiltroDeConsultaDeVendas,
    opcoes: { readonly veCusto: boolean },
  ): Promise<readonly VendaListada[]>;
}
