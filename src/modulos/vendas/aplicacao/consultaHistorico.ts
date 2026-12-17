// Portas de consulta paginada do histórico de vendas (F9-T02; D-72).
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';

export type VendaListadaTela = Dados & { readonly id: string };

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
  readonly vendas: readonly VendaListadaTela[];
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
  ): Promise<readonly VendaListadaTela[]>;
}
