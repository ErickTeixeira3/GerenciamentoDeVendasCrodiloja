// O saldo das telas do estoque (F13-T03): o de cada depósito, o total sem depósito e os mesmos números da consulta v1
// para o saldo v2 (em que o legado é a soma dos depósitos), que as telas usavam até a F13-T03. A comparação com a
// consulta v1 foi com ela para `scripts/migrations/lib/v1/estoque.test.ts`; o valor em estoque e o resumo do cartão
// conferem os números que a conta v1 dava (F13-T07).
import { describe, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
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

describe('saldo por depósito', () => {
  it('o depósito com entrada, zero sem entrada e o total sem depósito', () => {
    expect(saldoNoDeposito(comFeira, 'feira')).toBe(3);
    expect(saldoNoDeposito(comFeira, 'van')).toBe(0);
    expect(saldoNoDeposito(comFeira, null)).toBe(10);
    expect(saldoNoDeposito(vazio, null)).toBe(0);
    expect(totalDoSaldo(comFeira)).toBe(10);
    expect(totalDoSaldo(negativo)).toBe(-2);
    expect(totalDoSaldo(vazio)).toBe(0);
    expect(temSaldoNoDeposito(comFeira, 'loja')).toBe(true);
    expect(temSaldoNoDeposito({ loja: 0 }, 'loja')).toBe(true);
    expect(temSaldoNoDeposito(comFeira, 'van')).toBe(false);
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
    expect(valorEmEstoque(produtos, 'feira')).toBe(3000);
  });

  it('resumo do cartão: produtos com saldo positivo e as unidades deles', () => {
    expect(resumoDoDeposito([comFeira, negativo, vazio], 'loja')).toEqual({ produtosComEstoque: 1, unidades: 7 });
    expect(resumoDoDeposito([], 'loja')).toEqual({ produtosComEstoque: 0, unidades: 0 });
  });
});
