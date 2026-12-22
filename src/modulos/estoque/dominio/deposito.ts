// Depósito como o código novo o vê (F3-T02, F13-T01). O `padrao` vem de `Lojas/{l}/Configuracoes/estoque` (F6): é o
// depósito que a configuração da loja aponta.
export interface Deposito {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  readonly padrao: boolean;
  readonly excluido: boolean;
}

/** Saldo por depósito e por variante, só dos depósitos da loja da sessão (`Estoques/{depositoId}.porVariante`). */
export type SaldosPorDeposito = Readonly<Record<string, Readonly<Record<string, number>>>>;
