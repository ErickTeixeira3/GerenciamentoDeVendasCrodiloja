// Portas de consulta paginada do histórico de vendas (F9-T02; D-72). Desde a F13-T06 (AF-25), a consulta entrega a
// venda v2 listada (`VendaListada`), e não o objeto no formato da tela de hoje.
import type { VendaListada } from '../dominio/historicoV2';

export interface FiltroDeConsultaDeVendas {
  readonly origemId: string;
  readonly inicio: string;
  readonly fim: string;
  readonly categorias: readonly string[];
  readonly colecoes: readonly string[];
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
  contar(filtro: FiltroDeConsultaDeVendas): Promise<number>;
  listarParaCalculo(
    filtro: FiltroDeConsultaDeVendas,
    opcoes: { readonly veCusto: boolean },
  ): Promise<readonly VendaListada[]>;
}
