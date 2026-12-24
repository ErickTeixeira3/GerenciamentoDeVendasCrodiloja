// API pública da aplicação de vendas (D-72): os casos de uso e o ponto de extensão do lote de venda.
export {
  aplicarContribuidoresV2,
  criarRegistroDeContribuidoresDoLoteV2,
  type ContribuidorDoLoteDeVendaV2,
  type EscritasDoContribuidorV2,
  type MudancaDaVendaV2,
} from '../../aplicacao/contribuidoresV2';
export {
  cancelarVendaV2,
  editarVendaV2,
  registrarVendaV2,
  type CalculoDaEdicaoV2,
  type DependenciasDeVendasV2,
  type EdicaoDaVendaV2,
  type MudancaDaEdicaoV2,
  type ProdutosDaVendaV2,
  type VendaLidaV2,
  type VendaRegistradaNoAparelho,
  type VendasV2,
} from '../../aplicacao/vendasV2';
export type {
  FiltroDeConsultaDeVendas,
  FonteDeHistoricoPaginado,
  PaginaDeVendas,
} from '../../aplicacao/consultaHistorico';
export type {
  FonteDeIndicadoresDeVendas,
  FonteDeRankingDeCategorias,
  IndicadoresDeVendas,
} from '../../aplicacao/relatoriosPortas';
