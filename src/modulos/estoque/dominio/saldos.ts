// O saldo das telas do estoque (F13-T03; A2 corrigido desde a F6-T02.f): com o estoque v2, o saldo de um produto é o de
// cada depósito da loja (`Estoques/{depositoId}.porVariante`), e o total é a soma real deles. Sem depósito escolhido
// (`null`), as telas mostram o total. Substitui o `consultarEstoqueV1` nas telas: com o saldo v2, o "estoque implícito"
// do padrão (o legado menos os outros depósitos) é sempre zero, e as duas contas dão o mesmo número.
import { arredondarMeioParaCima, centavos, somar, type Centavos } from '@plataforma/dominio/dinheiro';

/** O saldo de um produto em cada depósito da loja em que ele tem entrada (a presença da chave importa). */
export type SaldoPorDeposito = Readonly<Record<string, number>>;

/** A soma dos depósitos. */
export const totalDoSaldo = (saldo: SaldoPorDeposito): number =>
  Object.values(saldo).reduce((total, n) => total + n, 0);

/** O saldo no depósito; sem depósito (`null`), o total. Um depósito sem entrada tem saldo zero. */
export const saldoNoDeposito = (saldo: SaldoPorDeposito, depositoId: string | null): number =>
  depositoId === null ? totalDoSaldo(saldo) : (saldo[depositoId] ?? 0);

/** O produto já tem entrada no depósito? */
export const temSaldoNoDeposito = (saldo: SaldoPorDeposito, depositoId: string): boolean =>
  Object.hasOwn(saldo, depositoId);

export interface ProdutoComSaldo {
  readonly ativo: boolean;
  readonly precoCentavos: Centavos;
  readonly saldo: SaldoPorDeposito;
}

/**
 * Valor em estoque (EST-03): produtos ativos, só o saldo positivo, a preço de venda. Um saldo fracionado (gravado pelo
 * app antigo) entra arredondado ao centavo, sem derrubar a aba (conferência da R4, R-0117).
 */
export const valorEmEstoque = (produtos: readonly ProdutoComSaldo[], depositoId: string | null): Centavos =>
  somar(
    ...produtos
      .filter((p) => p.ativo)
      .map((p) => {
        const quantidade = saldoNoDeposito(p.saldo, depositoId);
        return centavos(arredondarMeioParaCima(p.precoCentavos * (quantidade > 0 ? quantidade : 0)));
      }),
  );

/** O resumo do cartão do depósito: produtos com saldo positivo e o total das unidades deles, ativos ou não. */
export function resumoDoDeposito(
  saldos: readonly SaldoPorDeposito[],
  depositoId: string,
): { produtosComEstoque: number; unidades: number } {
  const positivos = saldos.map((s) => saldoNoDeposito(s, depositoId)).filter((q) => q > 0);
  return { produtosComEstoque: positivos.length, unidades: positivos.reduce((total, q) => total + q, 0) };
}
