// API pública da aplicação de estoque (D-72).
export {
  aplicarDeltasDeEstoqueV2,
  ajustarEstoqueV2,
  definirEstoqueV2,
  reporEstoqueV2,
  SEM_DEPOSITO,
  type AjusteDeEstoque,
  type DefinicaoDeEstoque,
  type DependenciasDoEstoqueV2,
  type ItemDaReposicao,
} from '../../aplicacao/estoqueV2';
export {
  criarParticipantesDaExclusaoDoDeposito,
  ULTIMO_DEPOSITO,
  type ParticipanteDaExclusaoDoDeposito,
  type ParticipantesDaExclusaoDoDeposito,
} from '../../aplicacao/exclusaoDoDeposito';
export { definirDepositoPadraoV2, type DependenciasDoDepositoPadraoV2 } from '../../aplicacao/depositoPadraoV2';
export {
  DEPOSITOS_IGUAIS,
  ITENS_POR_LOTE_DA_TRANSFERENCIA_V2,
  transferirEstoqueV2,
  type ItemDaTransferencia,
  type MovimentoDeEstoqueDto,
  type TransferenciaDeEstoque,
} from '../../aplicacao/transferenciaV2';
