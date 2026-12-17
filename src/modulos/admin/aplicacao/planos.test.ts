import { describe, expect, it } from 'vitest';

import { montarDadosDoPlano, normalizarLimitesDoPlano } from './planos';

describe('admin/aplicacao/planos (F8-T12)', () => {
  it('normaliza limites e monta dados do plano recusando id ou nome vazios', () => {
    expect(
      montarDadosDoPlano({ id: '', nome: 'Pro', publico: true, limites: {}, recursos: {}, testeDias: 0, ordem: 1 }),
    ).toEqual({
      ok: false,
      erro: 'dadosInvalidos',
    });

    const lim = normalizarLimitesDoPlano({ lojas: 3.9, produtos: -5, depositos: Number.NaN, membros: null });
    expect(lim).toEqual({ lojas: 3, produtos: 0, depositos: null, membros: null, fotos: null, vendasMes: null });

    const r = montarDadosDoPlano({
      id: 'pro',
      nome: '  Profissional  ',
      publico: true,
      limites: { lojas: 5, produtos: 1000 },
      recursos: { lotes: true, 'Invalido!': true },
      testeDias: 14,
      ordem: 2,
    });
    expect(r.ok).toBe(true);
    const montado = r.ok ? r : null;
    expect(montado?.id).toBe('pro');
    expect(montado?.dados.nome).toBe('Profissional');
    expect(montado?.dados.recursos).toEqual({ lotes: true });
    expect(montado?.dados.testeDias).toBe(14);
  });
});
