// Origem de venda (ex-evento, D-34) como o código novo a vê (F3-T02). `depositoId` nulo = depósito padrão.
export interface Origem {
  readonly id: string;
  readonly nome: string;
  readonly depositoId: string | null;
  readonly excluido: boolean;
}
