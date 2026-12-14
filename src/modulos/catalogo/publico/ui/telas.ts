// API pública das peças de tela do catálogo (F5-T05; D-72): o produto da tela, o pipeline de filtros e os componentes
// de busca, filtro e agrupamento, que o estoque usa nas suas abas. Fora do `index.ts`, para não entrarem na parte que
// o app baixa logo depois do login: só as telas sob demanda importam daqui.
export { CampoDeBusca, type VarianteDaBusca } from '../../ui/filtros/CampoDeBusca';
export { FiltrosDeClassificacao } from '../../ui/filtros/FiltrosDeClassificacao';
export { GruposDeProdutos } from '../../ui/filtros/GruposDeProdutos';
export { SeletorDeAgrupamento } from '../../ui/filtros/SeletorDeAgrupamento';
export { useFiltrosProdutos, type FiltrosDeProdutos } from '../../ui/filtros/useFiltrosProdutos';
export {
  classificacoesEmOrdem,
  produtosEmOrdem,
  type ClassificacaoDaTela,
  type ProdutoDaTela,
} from '../../ui/produtos/produtoDaTela';
