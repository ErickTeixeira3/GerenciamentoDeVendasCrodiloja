import { describe, expect, it } from 'vitest';

import { origemDeV1 } from './mapperV1';

describe('mapper v1 das origens', () => {
  it('nome antigo, depósito vazio vira padrão', () => {
    expect(origemDeV1('o', { Nome: 'Feira', depositoId: '' })).toEqual({
      id: 'o',
      nome: 'Feira',
      depositoId: null,
      excluido: false,
    });
    expect(origemDeV1('o', { depositoId: 'd1', excluido: true })).toEqual({
      id: 'o',
      nome: 'Origem sem nome',
      depositoId: 'd1',
      excluido: true,
    });
  });
});
