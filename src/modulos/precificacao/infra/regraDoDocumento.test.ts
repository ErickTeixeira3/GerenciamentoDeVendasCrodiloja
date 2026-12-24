// A regra gravada → a regra da venda (F6-T02; F13-T07: o caso veio de `dominio/precificacao.test.ts`, com o leitor).
import { describe, expect, it } from 'vitest';
import { regraDoDocumento } from './regraDoDocumento';

describe('regraDoDocumento', () => {
  it('converte documento v2 em centavos e bp', () => {
    expect(
      regraDoDocumento('o1', {
        ativo: true,
        comissao: { modo: 'percentual', bp: 500 },
        descontoPadrao: { modo: 'valor', centavos: 300 },
        precosPorProdutoCentavos: { p1: 800, bad: -1, ignored: null },
        precosPorColecaoCentavos: { k1: 900 },
        precosPorCategoriaCentavos: null,
      }),
    ).toEqual({
      id: 'o1',
      origemId: 'o1',
      origemNome: null,
      ativo: true,
      comissao: { modo: 'percentual', bp: 500 },
      descontoPadrao: { modo: 'valor', centavos: 300 },
      precosPorProduto: { p1: 800 },
      precosPorColecao: { k1: 900 },
      precosPorCategoria: {},
    });
    expect(
      regraDoDocumento('o2', {
        ativo: false,
        comissao: { modo: 'outro', bp: 0 },
        descontoPadrao: { modo: 'valor', centavos: 0 },
      }),
    ).toMatchObject({
      ativo: false,
      comissao: null,
      descontoPadrao: null,
    });
  });
});
