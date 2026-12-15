// API pública da aplicação de vendas (D-72): os casos de uso e o ponto de extensão do lote de venda.
export {
  aplicarContribuidores,
  criarRegistroDeContribuidoresDoLote,
  type ContribuidorDoLoteDeVenda,
  type EscritasDoContribuidor,
} from '../../aplicacao/contribuidores';
export {
  aplicarContribuidoresV2,
  criarRegistroDeContribuidoresDoLoteV2,
  type ContribuidorDoLoteDeVendaV2,
  type EscritasDoContribuidorV2,
  type MudancaDaVendaV2,
} from '../../aplicacao/contribuidoresV2';
export { cancelarVendaV1 } from '../../aplicacao/cancelarVenda';
export type { DependenciasDeVendas } from '../../aplicacao/dependencias';
export { editarVendaV1 } from '../../aplicacao/editarVenda';
export {
  registrarVendaV1,
  type DocumentoDaVendaV1,
  type VendaRegistradaNoAparelho,
} from '../../aplicacao/registrarVenda';
export {
  cancelarVendaV2,
  editarVendaV2,
  registrarVendaV2,
  type DependenciasDeVendasV2,
  type MudancaDaEdicaoV2,
  type ProdutosDaVendaV2,
  type VendaLidaV2,
  type VendasV2,
} from '../../aplicacao/vendasV2';
