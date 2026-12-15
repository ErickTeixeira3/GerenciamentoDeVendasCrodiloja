// API pública da aplicação de estoque (D-72).
export {
  ajustarEstoqueV1,
  definirEstoqueV1,
  ITENS_POR_LOTE_DA_REPOSICAO,
  reporEstoqueV1,
  type AjusteDeEstoque,
  type DefinicaoDeEstoque,
  type DependenciasDoEstoque,
  type ItemDaReposicao,
} from '../../aplicacao/ajustesDeEstoque';
export { definirDepositoPadraoV1, type DependenciasDoDepositoPadrao } from '../../aplicacao/depositoPadrao';
export { escreverMovimentoV1 } from '../../aplicacao/escritasV1';
// Estoque v2 (F6-T02.c): a venda v2 aplica os deltas no lote dela (F6-T02.e).
export {
  aplicarDeltasDeEstoqueV2,
  ajustarEstoqueV2,
  definirEstoqueV2,
  reporEstoqueV2,
  SEM_DEPOSITO,
  type DependenciasDoEstoqueV2,
} from '../../aplicacao/estoqueV2';
export { definirDepositoPadraoV2, type DependenciasDoDepositoPadraoV2 } from '../../aplicacao/depositoPadraoV2';
