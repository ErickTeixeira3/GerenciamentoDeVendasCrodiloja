// Venda v2 de teste (F6-T02.e): os campos da `VendaV2` que os testes dos totais e dos resumos não olham, com valores
// neutros. Quem monta uma venda de teste espalha isto e escreve só o que interessa.
import type { VendaV2 } from '@modulos/vendas/publico/dominio';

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
