import { describe, expect, it } from 'vitest';

import { classificacaoDeV1, produtoDeV1 } from './mapperV1';

describe('mapper v1 do catálogo', () => {
  it('produto: preço em centavos, referências, ativo por padrão e foto pelos campos antigos', () => {
    expect(
      produtoDeV1('p1', { nome: 'Brinco', preco: 12.5, categoria: { id: 'c1' }, Colecao: 'k1', imagem: 'i' }),
    ).toEqual({
      id: 'p1',
      nome: 'Brinco',
      precoCentavos: 1250,
      categoriaId: 'c1',
      colecaoId: 'k1',
      ativo: true,
      excluido: false,
      fotoUrl: 'i',
    });
    expect(produtoDeV1('p2', { Nome: 'Velho', preco: '3', ativo: false, excluido: true })).toMatchObject({
      nome: 'Velho',
      precoCentavos: 300,
      categoriaId: null,
      colecaoId: null,
      ativo: false,
      excluido: true,
      fotoUrl: null,
    });
    expect(produtoDeV1('p3', null)).toMatchObject({ nome: 'Produto sem nome', precoCentavos: 0 });
  });

  it('categoria e coleção', () => {
    expect(classificacaoDeV1('c', { Nome: 'Anéis' })).toEqual({ id: 'c', nome: 'Anéis', excluido: false });
    expect(classificacaoDeV1('c', { excluido: true })).toEqual({ id: 'c', nome: 'Sem Nome', excluido: true });
  });
});
