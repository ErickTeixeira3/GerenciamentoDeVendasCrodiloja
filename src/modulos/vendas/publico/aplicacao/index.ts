// API pública da aplicação de vendas (D-72): os casos de uso e o ponto de extensão do lote de venda.
export {
  aplicarContribuidores,
  criarRegistroDeContribuidoresDoLote,
  type ContribuidorDoLoteDeVenda,
  type EscritasDoContribuidor,
} from '../../aplicacao/contribuidores';
export type { DependenciasDeVendas } from '../../aplicacao/dependencias';
export {
  registrarVendaV1,
  type DocumentoDaVendaV1,
  type VendaRegistradaNoAparelho,
} from '../../aplicacao/registrarVenda';
