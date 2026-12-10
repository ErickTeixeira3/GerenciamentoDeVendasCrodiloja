import { describe, expect, it } from 'vitest';

import { regraDeV1 } from './mapperV1';

describe('mapper v1 da precificação', () => {
  it('regra com eventoId antigo e mapas em reais; mapa inválido vira vazio', () => {
    expect(
      regraDeV1('r1', { eventoId: 'o1', precosPorProduto: { p1: 10, p2: null, p3: -1 }, precosPorColecao: 'x' }),
    ).toMatchObject({
      id: 'r1',
      origemId: 'o1',
      ativo: true,
      precosPorProduto: { p1: 1000, p2: 0 },
      precosPorColecao: {},
    });
  });
});
