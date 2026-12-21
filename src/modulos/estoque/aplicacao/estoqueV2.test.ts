// `aplicarDeltasDeEstoqueV2` (F6-T02.c), a função que a venda v2 usa: um incremento por depósito, somando os deltas.
import { describe, expect, it } from 'vitest';

import type { ContadoresV2 } from '@plataforma/aplicacao/documentosV2';
import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { aplicarDeltasDeEstoqueV2 } from './estoqueV2';

function gravador() {
  const chamadas: unknown[] = [];
  const estoques: ContadoresV2 = {
    incrementar: (_escritas, id, deltas, ultimaOperacao, extras) =>
      chamadas.push({ id, deltas, ultimaOperacao, extras }),
  };
  return { chamadas, estoques, escritas: {} as Escritas };
}

describe('aplicarDeltasDeEstoqueV2', () => {
  it('agrupa por depósito, soma a mesma variante, separa os lotes e pula a soma zero', () => {
    const { chamadas, estoques, escritas } = gravador();
    aplicarDeltasDeEstoqueV2(
      escritas,
      estoques,
      [
        { varianteId: 'p1', depositoId: 'd1', loteId: null, delta: -2 },
        { varianteId: 'p2', depositoId: 'd1', loteId: null, delta: -1 },
        { varianteId: 'p1', depositoId: 'd1', loteId: null, delta: -3 },
        { varianteId: 'p3', depositoId: 'd2', loteId: 'L1', delta: 4 },
        { varianteId: 'p4', depositoId: 'd3', loteId: null, delta: 2 },
        { varianteId: 'p4', depositoId: 'd3', loteId: null, delta: -2 },
        { varianteId: 'p5', depositoId: 'd2', loteId: 'L2', delta: 1 },
        { varianteId: 'p5', depositoId: 'd2', loteId: 'L2', delta: -1 },
      ],
      'Venda-v1-1',
    );
    expect(chamadas).toEqual([
      { id: 'd1', deltas: { porVariante: { p1: -5, p2: -1 } }, ultimaOperacao: 'Venda-v1-1', extras: undefined },
      {
        id: 'd2',
        deltas: { porVariante: { p3: 4 }, porLote: { p3: { L1: 4 } } },
        ultimaOperacao: 'Venda-v1-1',
        extras: undefined,
      },
    ]);
  });

  it('sem deltas não grava; delta não inteiro é erro de programação', () => {
    const { chamadas, estoques, escritas } = gravador();
    aplicarDeltasDeEstoqueV2(escritas, estoques, [], 'x');
    expect(chamadas).toEqual([]);
    expect(() =>
      aplicarDeltasDeEstoqueV2(
        escritas,
        estoques,
        [{ varianteId: 'p', depositoId: 'd', loteId: null, delta: 0.5 }],
        'x',
      ),
    ).toThrow(/não inteiro/);
  });
});
