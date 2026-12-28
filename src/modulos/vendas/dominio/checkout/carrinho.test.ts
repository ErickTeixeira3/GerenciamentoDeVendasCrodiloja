// O produto do catálogo no carrinho (F13-T05; D-97, B): o PDV adiciona a entidade do catálogo, em centavos, sem a ida
// e volta em reais do formato de tela v1 (os conversores dos produtos); sem custo, zero, como gravava.
import { describe, expect, it } from 'vitest';

import { produtoDeTeste } from '../../../../../tests/suporte/entidades';
import { centavos } from '@plataforma/dominio/dinheiro';
import { adicionarAoCarrinho, produtoDoCarrinho } from './carrinho';
import { REGISTROS } from '../../../../../tests/suporte/registros';

describe('produtoDoCarrinho', () => {
  it('o preço de tabela e o custo em centavos; categoria e coleção como estão', () => {
    const produto = produtoDeTeste({
      id: 'p1',
      nome: 'Botton',
      precoCentavos: 1250,
      custoCentavos: 400,
      categoriaId: 'c1',
      colecaoId: 'co1',
    });
    expect(produtoDoCarrinho(produto)).toEqual({
      produtoId: 'p1',
      nome: 'Botton',
      precoTabelaCentavos: centavos(1250),
      precoCustoCentavos: centavos(400),
      categoriaId: 'c1',
      colecaoId: 'co1',
    });
  });

  it('sem custo, zero; sem categoria nem coleção, null; entra no carrinho pelo preço de tabela', () => {
    const p = produtoDoCarrinho(produtoDeTeste({ id: 'p2', nome: 'Adesivo', precoCentavos: 500 }));
    expect(p).toMatchObject({ precoCustoCentavos: 0, categoriaId: null, colecaoId: null });
    const [item] = adicionarAoCarrinho([], p, null, REGISTROS.elosDePreco);
    expect(item).toMatchObject({ produtoId: 'p2', quantidade: 1, preco: { precoUnitarioCentavos: 500 } });
  });
});
