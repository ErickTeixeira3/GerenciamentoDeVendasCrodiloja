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
