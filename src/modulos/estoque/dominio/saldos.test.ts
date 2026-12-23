// O saldo das telas do estoque (F13-T03): o de cada depósito, o total sem depósito e os mesmos números do
// `consultarEstoqueV1` para o saldo v2 (em que o legado é a soma dos depósitos), que as telas usavam até aqui.
import { describe, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { consultarEstoqueV1, resumoDoDepositoV1, valorEmEstoqueV1 } from './estoqueV1';
import {
  resumoDoDeposito,
  saldoNoDeposito,
  temSaldoNoDeposito,
  totalDoSaldo,
  valorEmEstoque,
  type SaldoPorDeposito,
} from './saldos';

const comFeira: SaldoPorDeposito = { loja: 7, feira: 3 };
const negativo: SaldoPorDeposito = { loja: -2 };
const vazio: SaldoPorDeposito = {};
/** Como as telas liam o saldo v2 até a F13-T03: o legado é a soma dos depósitos. */
const comoV1 = (saldo: SaldoPorDeposito) => ({ legado: totalDoSaldo(saldo), porDeposito: saldo });

describe('saldo por depósito', () => {
  it('o depósito com entrada, zero sem entrada e o total sem depósito', () => {
    expect(saldoNoDeposito(comFeira, 'feira')).toBe(3);
    expect(saldoNoDeposito(comFeira, 'van')).toBe(0);
    expect(saldoNoDeposito(comFeira, null)).toBe(10);
    expect(saldoNoDeposito(vazio, null)).toBe(0);
    expect(temSaldoNoDeposito(comFeira, 'loja')).toBe(true);
    expect(temSaldoNoDeposito({ loja: 0 }, 'loja')).toBe(true);
    expect(temSaldoNoDeposito(comFeira, 'van')).toBe(false);
  });

  it('dá o mesmo número que o consultarEstoqueV1 com o saldo v2, em qualquer depósito e com qualquer padrão', () => {
    for (const saldo of [comFeira, negativo, vazio])
      for (const depositoId of ['loja', 'feira', 'van', null])
        for (const padraoId of ['loja', 'van', null])
          expect(saldoNoDeposito(saldo, depositoId)).toBe(consultarEstoqueV1(comoV1(saldo), depositoId, padraoId));
  });

  it('valor em estoque: ativos, só o positivo, a preço de venda, com o fracionado arredondado (EST-03)', () => {
    const produtos = [
      { ativo: true, precoCentavos: centavos(1000), saldo: comFeira },
      { ativo: true, precoCentavos: centavos(500), saldo: negativo },
      { ativo: false, precoCentavos: centavos(900), saldo: comFeira },
    ];
    expect(valorEmEstoque(produtos, 'loja')).toBe(7000);
    expect(valorEmEstoque(produtos, null)).toBe(10000);
    expect(valorEmEstoque([{ ativo: true, precoCentavos: centavos(333), saldo: { loja: 2.5 } }], null)).toBe(833);
    for (const depositoId of ['loja', 'feira', null])
      expect(valorEmEstoque(produtos, depositoId)).toBe(
        valorEmEstoqueV1(
          produtos.map((p) => ({ ativo: p.ativo, precoCentavos: p.precoCentavos, estoque: comoV1(p.saldo) })),
          depositoId,
          'loja',
        ),
      );
  });

  it('resumo do cartão: produtos com saldo positivo e as unidades deles', () => {
    expect(resumoDoDeposito([comFeira, negativo, vazio], 'loja')).toEqual({ produtosComEstoque: 1, unidades: 7 });
    expect(resumoDoDeposito([comFeira, negativo, vazio], 'loja')).toEqual(
      resumoDoDepositoV1([comFeira, negativo, vazio].map(comoV1), 'loja', 'loja'),
    );
    expect(resumoDoDeposito([], 'loja')).toEqual({ produtosComEstoque: 0, unidades: 0 });
  });
});
