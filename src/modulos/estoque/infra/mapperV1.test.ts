import { describe, expect, it } from 'vitest';

import { depositoDeV1, estoqueDoProdutoDeV1 } from './mapperV1';

describe('mapper v1 do estoque', () => {
  it('depósito', () => {
    expect(depositoDeV1('d', { Nome: 'Loja', padrao: 1, descricao: 7 })).toEqual({
      id: 'd',
      nome: 'Loja',
      descricao: '',
      padrao: true,
      excluido: false,
    });
  });

  it('estoque do produto: legado e entradas por depósito, com a presença da chave', () => {
    expect(estoqueDoProdutoDeV1({ estoque: '5', estoquePorDeposito: { d1: '2', d2: 0 } })).toEqual({
      legado: 5,
      porDeposito: { d1: 2, d2: 0 },
    });
    expect(estoqueDoProdutoDeV1({ estoquePorDeposito: 3 })).toEqual({ legado: 0, porDeposito: {} });
  });
});
