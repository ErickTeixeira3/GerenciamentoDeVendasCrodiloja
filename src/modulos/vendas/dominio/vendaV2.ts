// A venda v2 no domínio (F6-T10.b; D-12, D-13, D-43, D-55, D-75; plano §5.2, "Venda v2"): os campos de negócio
// de `Lojas/{l}/Vendas/{id}` que os totais e os resumos usam, sem os metadados, com o instante em `Date`. O esquema
// (`../infra/esquemas.ts`) é a fonte do formato gravado. A T02.e completa o tipo com o resto da venda; os
// contribuidores do lote de venda leem a venda por aqui.
export interface ItemDaVendaV2 {
  readonly produtoId: string;
  readonly varianteId: string;
  readonly produtoVersao: number | null;
  readonly tipoProduto: string;
  readonly nome: string;
  readonly varianteDescricao: string;
  readonly categoriaId: string | null;
  readonly categoriaNome: string | null;
  readonly colecaoId: string | null;
  readonly colecaoNome: string | null;
  readonly unidade: string;
  readonly quantidade: number;
  readonly precoTabelaCentavos: number;
  readonly precoUnitarioCentavos: number;
  readonly origemPreco: string;
  readonly subtotalCentavos: number;
  readonly descontoAlocadoCentavos: number;
  readonly totalCentavos: number;
}

export interface PagamentoDaVendaV2 {
  readonly forma: string;
  readonly valorCentavos: number;
  readonly parcelas: number;
  readonly transacao: null;
}

export interface EstoqueAplicadoV2 {
  readonly varianteId: string;
  readonly depositoId: string;
  readonly loteId: string | null;
  readonly quantidade: number;
}

export type SituacaoDaVendaV2 = 'ativa' | 'cancelada';

/** Os campos que os totais e os resumos usam; a venda completa (T02.e) os estende. */
export interface VendaV2 {
  readonly status: SituacaoDaVendaV2 | (string & {});
  readonly registradaEm: Date;
  readonly vendedorUid: string;
  readonly origemId: string;
  readonly edicaoId: string | null;
  readonly depositoId: string;
  readonly pagamentos: readonly PagamentoDaVendaV2[];
  readonly itens: readonly ItemDaVendaV2[];
  readonly subtotalCentavos: number;
  readonly descontoCentavos: number;
  readonly totalCentavos: number;
  readonly taxaCentavos: number;
  readonly comissaoCentavos: number;
  readonly itensQtd: number;
  readonly estoqueAplicado: readonly EstoqueAplicadoV2[];
}
