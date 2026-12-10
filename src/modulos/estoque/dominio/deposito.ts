// Depósito como o código novo o vê (F3-T02). O `padrao` é do formato v1; na F6 vai para `Configuracoes/estoque`.
import type { DepositoV1 } from './estoqueV1';

export interface Deposito extends DepositoV1 {
  readonly descricao: string;
  readonly excluido: boolean;
}
