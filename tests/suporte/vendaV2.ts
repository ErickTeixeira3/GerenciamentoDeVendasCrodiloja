// Venda v2 de teste (F6-T02.e): os campos da `VendaV2` que os testes dos totais e dos resumos não olham, com valores
// neutros. Quem monta uma venda de teste espalha isto e escreve só o que interessa. A venda listada no histórico
// (F13-T06) sai de `vendaListadaDeTeste`, com o mesmo resto.
import type { ItemDaVendaListada, VendaListada, VendaV2 } from '@modulos/vendas/publico/dominio';

export const RESTO_DA_VENDA_V2 = {
  codigo: 'V1',
  vendedorNome: 'Vendedor',
  appVersao: '0.0.0+teste',
  versaoMotor: 'checkout@1',
  canal: 'pdv',
  origemNome: 'Feira',
  depositoNome: 'Loja',
  caixaId: null,
  contextoPreco: null,
  descontosDesligados: [],
  clienteId: null,
  documentoFiscal: null,
  ajustes: [],
  comissoes: [],
  liquidoCentavos: 0,
  categoriaIds: [],
  colecaoIds: [],
  semCategoria: false,
  semColecao: false,
  observacoes: '',
  cancelamento: null,
  legado: false,
} satisfies Omit<
  VendaV2,
  | 'status'
  | 'registradaEm'
  | 'vendedorUid'
  | 'origemId'
  | 'edicaoId'
  | 'depositoId'
  | 'pagamentos'
  | 'itens'
  | 'subtotalCentavos'
  | 'descontoCentavos'
  | 'totalCentavos'
  | 'taxaCentavos'
  | 'comissaoCentavos'
  | 'itensQtd'
  | 'estoqueAplicado'
>;

/** Um item da venda listada no histórico (F13-T06): R$ 0,00, 1 unidade de tabela, sem categoria, coleção nem custo. */
export const itemListadoDeTeste = (
  i: Partial<ItemDaVendaListada> & { readonly produtoId: string },
): ItemDaVendaListada => ({
  varianteId: i.produtoId,
  produtoVersao: 1,
  tipoProduto: 'simples',
  nome: i.produtoId,
  varianteDescricao: '',
  categoriaId: null,
  categoriaNome: null,
  colecaoId: null,
  colecaoNome: null,
  unidade: 'un',
  quantidade: 1,
  precoTabelaCentavos: 0,
  precoUnitarioCentavos: 0,
  origemPreco: 'TABELA',
  subtotalCentavos: 0,
  descontoAlocadoCentavos: 0,
  totalCentavos: 0,
  custoUnitarioCentavos: 0,
  ...i,
});

/**
 * Uma venda listada no histórico (F13-T06; antes, o objeto no formato da tela): ativa, na versão 1, registrada no
 * instante 0, na origem `o1`, no pix, sem itens e com tudo zerado, salvo o que o teste dá.
 */
export const vendaListadaDeTeste = (v: Partial<VendaListada> & { readonly id: string }): VendaListada => ({
  ...RESTO_DA_VENDA_V2,
  versao: 1,
  status: 'ativa',
  registradaEm: new Date(0),
  vendedorUid: 'u1',
  origemId: 'o1',
  edicaoId: null,
  depositoId: 'd1',
  pagamentos: [{ forma: 'pix', valorCentavos: v.totalCentavos ?? 0, parcelas: 1, transacao: null }],
  itens: [],
  subtotalCentavos: 0,
  descontoCentavos: 0,
  totalCentavos: 0,
  taxaCentavos: 0,
  comissaoCentavos: 0,
  itensQtd: 0,
  estoqueAplicado: [],
  ...v,
});
