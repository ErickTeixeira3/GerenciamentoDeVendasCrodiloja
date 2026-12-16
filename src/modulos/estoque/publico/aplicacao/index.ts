// API pública da aplicação de estoque (D-72).
export {
  aplicarDeltasDeEstoqueV2,
  ajustarEstoqueV2,
  definirEstoqueV2,
  reporEstoqueV2,
  zerarEstoqueDoDepositoV2,
  SEM_DEPOSITO,
  type AjusteDeEstoque,
  type DefinicaoDeEstoque,
  type DependenciasDoEstoqueV2,
  type ItemDaReposicao,
} from '../../aplicacao/estoqueV2';
export { definirDepositoPadraoV2, type DependenciasDoDepositoPadraoV2 } from '../../aplicacao/depositoPadraoV2';
