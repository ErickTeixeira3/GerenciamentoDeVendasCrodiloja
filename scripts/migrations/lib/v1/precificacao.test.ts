// A regra e o produto no formato v1 (F2-T03; F13-T07: os casos vieram de
// `src/modulos/precificacao/dominio/precificacao.test.ts`, com o código, D-97, C).
import { describe, expect, it } from 'vitest';
import { itemPrecificavelDeProdutoV1, origemPrecoV1, regraDeLegado } from './precificacao';

describe('formato de hoje', () => {
  it('regraDeLegado: ids, nome, ativo, ajustes > 0 e preços aceitos como no service', () => {
    const r = regraDeLegado({
      id: 'r9',
      eventoId: 'ev',
      origemNome: '',
      ativo: null,
      comissaoPadrao: { tipo: 'pct', valor: 10 },
      descontoPadrao: { tipo: 'val', valor: 0 },
      precosPorProduto: { a: 12.5, b: null, c: 'x', d: -1, e: undefined, f: '3,5' },
      precosPorColecao: null,
    });
    expect(r).toEqual({
      id: 'r9',
      origemId: 'ev',
      origemNome: null,
      ativo: true,
      comissao: { modo: 'percentual', bp: 1000 },
      descontoPadrao: null,
      precosPorProduto: { a: 1250, b: 0 },
      precosPorColecao: {},
      precosPorCategoria: {},
    });
    expect(regraDeLegado({ origemId: 'o', eventoId: 'ev', origemNome: 'O', ativo: false })).toMatchObject({
      id: '',
      origemId: 'o',
      origemNome: 'O',
      ativo: false,
      comissao: null,
    });
    expect(regraDeLegado({}).origemId).toBe('');
  });

  it('origemPreco como é gravado hoje', () => {
    expect(origemPrecoV1('TABELA')).toBe('TABELA_PADRAO');
    expect(origemPrecoV1('REGRA_PRODUTO')).toBe('REGRA_ORIGEM_PRODUTO');
    expect(origemPrecoV1('REGRA_COLECAO')).toBe('REGRA_ORIGEM_COLECAO');
    expect(origemPrecoV1('REGRA_CATEGORIA')).toBe('REGRA_ORIGEM_CATEGORIA');
    expect(origemPrecoV1('MANUAL')).toBe('EDICAO_MANUAL');
  });
});

describe('itemPrecificavelDeProdutoV1', () => {
  it('converte o produto de hoje', () => {
    expect(itemPrecificavelDeProdutoV1({ id: 'p', preco: '12.5', categoriaId: '', colecaoId: 'c' })).toEqual({
      produtoId: 'p',
      precoTabelaCentavos: 1250,
      categoriaId: null,
      colecaoId: 'c',
    });
    expect(itemPrecificavelDeProdutoV1({ categoriaId: 'k' })).toEqual({
      produtoId: '',
      precoTabelaCentavos: 0,
      categoriaId: 'k',
      colecaoId: null,
    });
  });
});
