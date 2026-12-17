// API pública da interface do módulo (D-72): só o app e os módulos de cima importam daqui.
export * from '../../ui/stores';
export * from '../../ui/carrinho';
export * from '../../ui/vendasPendentes';
export * from '../../ui/useCarrinho';
// As dependências da tela do PDV (F5-T03.b2): o `app/` dá o valor; a tela vem sob demanda, pela `carregarTela` da seção.
export * from '../../ui/pdv/dependencias';
export * from '../../ui/pdv/ProvedorDoPdv';
// As do histórico (F5-T04.a), do mesmo jeito.
export * from '../../ui/historico/dependencias';
export * from '../../ui/historico/ProvedorDoHistorico';
export { IndicadoresDoHistorico, type IndicadoresFormatados } from '../../ui/historico/IndicadoresDoHistorico';
export type { ProdutoParaEdicaoV2 } from '../../dominio/edicao/edicaoV2';
