// O item da venda listada no histórico como item da edição (F13-T06; AF-25): o `itemEditavelDaVenda`, que substitui o
// `itemEditavelDeGravado` sobre o objeto da tela.
import { describe, expect, it } from 'vitest';

import { itemEditavelDaVenda } from './edicaoV2';

describe('itemEditavelDaVenda', () => {
  it('vira o item editável, com os mesmos padrões da ida e volta pela tela', () => {
    const gravado = {
      produtoId: 'p1',
      varianteId: 'p1-g',
      produtoVersao: 4,
      tipoProduto: 'kit',
      nome: 'Botton',
      varianteDescricao: 'Grande',
      categoriaId: 'c1',
      categoriaNome: 'Bottons',
      colecaoId: 'k1',
      colecaoNome: 'Aurora',
      unidade: 'cx',
      quantidade: 3,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 800,
      origemPreco: 'REGRA_PRODUTO',
      subtotalCentavos: 2400,
      descontoAlocadoCentavos: 0,
      totalCentavos: 2400,
      custoUnitarioCentavos: 400,
    };
    expect(itemEditavelDaVenda(gravado)).toEqual({
      produtoId: 'p1',
      varianteId: 'p1-g',
      produtoVersao: 4,
      tipoProduto: 'kit',
      nome: 'Botton',
      varianteDescricao: 'Grande',
      categoriaId: 'c1',
      categoriaNome: 'Bottons',
      colecaoId: 'k1',
      colecaoNome: 'Aurora',
      unidade: 'cx',
      quantidade: 3,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 800,
      origemPreco: 'REGRA_PRODUTO',
      custoUnitarioCentavos: 400,
    });
    // Sem nome, versão, variante, tipo, unidade e classificação; quantidade zero; centavos quebrados; origem desconhecida.
    expect(
      itemEditavelDaVenda({
        ...gravado,
        varianteId: '',
        produtoVersao: null,
        tipoProduto: '',
        nome: '',
        categoriaId: '',
        categoriaNome: '',
        colecaoId: null,
        colecaoNome: null,
        unidade: '',
        quantidade: 0,
        precoTabelaCentavos: 999.6,
        precoUnitarioCentavos: 799.5,
        origemPreco: 'TABELA_PADRAO',
        custoUnitarioCentavos: 0.4,
      }),
    ).toMatchObject({
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Produto',
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 1,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 800,
      origemPreco: 'TABELA',
      custoUnitarioCentavos: 0,
    });
  });
});
