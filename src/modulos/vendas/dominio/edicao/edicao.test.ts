import { describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import {
  editarPrecoV1,
  editarQuantidadeV1,
  itemDaEdicaoDeLegado,
  itemGravadoDaEdicaoV1,
  itemNovoDaEdicaoV1,
  naturezaDaEdicaoV1,
  totaisDaEdicaoV1,
} from './edicaoV1';

const c = centavos;

describe('edição de venda v1 (VENEDI-*)', () => {
  it('normaliza o item gravado como a tela de hoje', () => {
    expect(
      itemDaEdicaoDeLegado({
        produtoId: 'p1',
        nome: 'Camiseta',
        quantidade: 2,
        precoUnitario: 45,
        precoOriginal: 50,
        origemPreco: 'REGRA_ORIGEM_PRODUTO',
        regraPrecoId: 'r1',
        regraPrecoNome: 'Feira',
        precoCusto: 20.5,
        categoriaId: 'cat',
        colecaoId: 'col',
        subtotal: 90,
      }),
    ).toEqual({
      produtoId: 'p1',
      nome: 'Camiseta',
      quantidade: 2,
      precoUnitarioCentavos: 4500,
      precoOriginalCentavos: 5000,
      origemPreco: 'REGRA_ORIGEM_PRODUTO',
      regraPrecoId: 'r1',
      regraPrecoNome: 'Feira',
      precoCustoCentavos: 2050,
      categoriaId: 'cat',
      colecaoId: 'col',
    });
  });

  it('item antigo: sem preço unitário sai de subtotal ÷ quantidade; quantidade 0 vira 1; campos vazios', () => {
    expect(itemDaEdicaoDeLegado({ quantidade: 4, subtotal: 100 })).toMatchObject({
      produtoId: '',
      nome: 'Produto',
      quantidade: 4,
      precoUnitarioCentavos: 2500,
      precoOriginalCentavos: 0,
      origemPreco: 'TABELA_PADRAO',
      regraPrecoId: null,
      categoriaId: '',
    });
    expect(itemDaEdicaoDeLegado({ quantidade: 0, subtotal: 100 })).toMatchObject({
      quantidade: 1,
      precoUnitarioCentavos: 0,
    });
    expect(itemDaEdicaoDeLegado({ precoUnitario: 12 }).precoOriginalCentavos).toBe(1200);
  });

  it('item novo entra pelo preço de tabela (M19); preço digitado é manual; quantidade mínima 1', () => {
    const novo = itemNovoDaEdicaoV1({
      produtoId: 'p2',
      nome: 'Boné',
      precoTabelaCentavos: c(3000),
      precoCustoCentavos: c(1000),
      categoriaId: null,
      colecaoId: 'col',
    });
    expect(novo).toMatchObject({
      quantidade: 1,
      precoUnitarioCentavos: 3000,
      origemPreco: 'TABELA_PADRAO',
      categoriaId: '',
      colecaoId: 'col',
    });
    expect(editarPrecoV1(novo, c(-5))).toMatchObject({ precoUnitarioCentavos: 0, origemPreco: 'EDICAO_MANUAL' });
    expect(editarQuantidadeV1(novo, 0).quantidade).toBe(1);
    expect(editarQuantidadeV1(novo, 3).quantidade).toBe(3);
    expect(
      itemNovoDaEdicaoV1({ ...novo, precoTabelaCentavos: c(1), categoriaId: 'cat', colecaoId: null }),
    ).toMatchObject({ categoriaId: 'cat', colecaoId: '' });
  });

  it('totais: desconto além do subtotal zera o total; lucro sem taxa; líquido com a taxa antiga só se havia o campo', () => {
    const itens = [
      itemDaEdicaoDeLegado({ quantidade: 2, precoUnitario: 45, precoCusto: 20 }),
      itemDaEdicaoDeLegado({ quantidade: 1, precoUnitario: 30, precoCusto: 10 }),
    ];
    expect(totaisDaEdicaoV1(itens, c(2000), { taxaCentavos: c(120), tinhaLiquido: true })).toEqual({
      subtotalCentavos: 12000,
      totalCentavos: 10000,
      custoCentavos: 5000,
      lucroEstimadoCentavos: 5000,
      liquidoCentavos: 9880,
    });
    expect(totaisDaEdicaoV1(itens, c(20000), { taxaCentavos: c(120), tinhaLiquido: false })).toMatchObject({
      totalCentavos: 0,
      lucroEstimadoCentavos: -5000,
      liquidoCentavos: 0,
    });
  });

  it('item da edição volta ao formato gravado, com o subtotal recalculado (F2-T10c)', () => {
    const item = editarQuantidadeV1(
      itemDaEdicaoDeLegado({ produtoId: 'p1', nome: 'Camiseta', quantidade: 1, precoUnitario: 0.1, precoCusto: 0.05 }),
      3,
    );
    expect(itemGravadoDaEdicaoV1(item)).toEqual({
      produtoId: 'p1',
      nome: 'Camiseta',
      quantidade: 3,
      precoUnitario: 0.1,
      precoOriginal: 0.1,
      origemPreco: 'TABELA_PADRAO',
      regraPrecoId: null,
      regraPrecoNome: null,
      precoCusto: 0.05,
      subtotal: 0.3,
      categoriaId: '',
      colecaoId: '',
    });
  });

  it('natureza do desconto só muda quando ele muda', () => {
    expect(naturezaDaEdicaoV1(c(500), c(500))).toBeNull();
    expect(naturezaDaEdicaoV1(c(300), c(500))).toBe('MANUAL');
    expect(naturezaDaEdicaoV1(c(0), c(500))).toBe('NENHUM');
  });
});
