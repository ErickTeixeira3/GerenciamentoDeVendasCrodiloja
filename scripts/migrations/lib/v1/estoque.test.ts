// A consulta de estoque v1 (F2-T07; A2; F13-T07: os casos vieram de `src/modulos/estoque/dominio/estoque.test.ts` e
// `saldos.test.ts`, com o código, D-97, C).
import { describe, expect, it } from 'vitest';
import { saldoNoDeposito, totalDoSaldo, type SaldoPorDeposito } from '@modulos/estoque/publico/dominio';
import { consultarEstoqueV1, estoqueDoProdutoDeLegado } from './estoque';

// Legado 10; a loja (padrão) não tem entrada; a feira tem 3.
const comFeira = estoqueDoProdutoDeLegado({ estoque: 10, estoquePorDeposito: { feira: 3 } });
const semEntradas = estoqueDoProdutoDeLegado({ estoque: '7' });

describe('consulta de estoque v1 (A2)', () => {
  it('lê o documento de hoje', () => {
    expect(estoqueDoProdutoDeLegado({ estoque: 'x', estoquePorDeposito: { a: '2', b: null } })).toEqual({
      legado: 0,
      porDeposito: { a: 2, b: 0 },
    });
    expect(estoqueDoProdutoDeLegado(null)).toEqual({ legado: 0, porDeposito: {} });
  });

  it('todos os depósitos: soma as entradas e ignora o implícito do padrão (A2); sem entradas, o legado', () => {
    expect(consultarEstoqueV1(comFeira, 'all', 'loja')).toBe(3);
    expect(consultarEstoqueV1(comFeira, null)).toBe(3);
    expect(consultarEstoqueV1(semEntradas, 'all')).toBe(7);
  });

  it('um depósito: a entrada; o padrão sem entrada mostra o legado menos os outros; outro sem entrada, 0', () => {
    expect(consultarEstoqueV1(comFeira, 'feira', 'loja')).toBe(3);
    expect(consultarEstoqueV1(comFeira, 'loja', 'loja')).toBe(7);
    expect(
      consultarEstoqueV1(estoqueDoProdutoDeLegado({ estoque: 1, estoquePorDeposito: { feira: 3 } }), 'loja', 'loja'),
    ).toBe(0);
    expect(consultarEstoqueV1(comFeira, 'loja', null)).toBe(0);
    expect(consultarEstoqueV1(null, 'loja', 'loja')).toBe(0);
  });
});

describe('o saldo v2 das telas × a consulta v1 (F13-T03)', () => {
  /** Como as telas liam o saldo v2 até a F13-T03: o legado é a soma dos depósitos. */
  const comoV1 = (saldo: SaldoPorDeposito) => ({ legado: totalDoSaldo(saldo), porDeposito: saldo });

  it('dá o mesmo número que o consultarEstoqueV1 com o saldo v2, em qualquer depósito e com qualquer padrão', () => {
    for (const saldo of [{ loja: 7, feira: 3 }, { loja: -2 }, {}])
      for (const depositoId of ['loja', 'feira', 'van', null])
        for (const padraoId of ['loja', 'van', null])
          expect(saldoNoDeposito(saldo, depositoId)).toBe(consultarEstoqueV1(comoV1(saldo), depositoId, padraoId));
  });
});
