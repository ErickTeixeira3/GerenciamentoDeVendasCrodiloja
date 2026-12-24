// A promoção e a linha do carrinho no formato v1 (F2-T04; F13-T07: os casos vieram de
// `src/modulos/promocoes/dominio/promocoes.test.ts`, com o código, D-97, C).
import { describe, expect, it } from 'vitest';
import { linhaDeItemV1, promocaoDeLegado } from './promocoes';

describe('formato de hoje', () => {
  it('promocaoDeLegado: padrões do motor e o sentinela "todas"', () => {
    expect(promocaoDeLegado({})).toEqual({
      id: '',
      nome: '',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: [],
      quantidadeMinima: 1,
      modoAplicacao: 'lote',
      desconto: { modo: 'valor', centavos: 0 },
      origemIds: null,
    });
    const p = promocaoDeLegado({
      id: 'x',
      nome: 'N',
      ativo: false,
      tipoAlvo: 'produto',
      alvoIds: ['a'],
      quantidadeMinima: '0',
      modoAplicacao: 'qualquer',
      tipoDesconto: 'pct',
      valorDesconto: '12.5',
      origemIds: ['o1'],
    });
    expect(p).toMatchObject({ ativo: false, quantidadeMinima: 1, modoAplicacao: 'atingiu', origemIds: ['o1'] });
    expect(p.desconto).toEqual({ modo: 'percentual', bp: 1250 });
    expect(promocaoDeLegado({ origemIds: ['o1', 'todas'], quantidadeMinima: 3 }).origemIds).toBeNull();
    expect(promocaoDeLegado({ quantidadeMinima: 3 }).quantidadeMinima).toBe(3);
  });

  it('linhaDeItemV1', () => {
    expect(linhaDeItemV1({ produtoId: 'p', categoriaId: '', colecaoId: 'c', quantidade: 2, subtotal: 19.9 })).toEqual({
      produtoId: 'p',
      categoriaId: null,
      colecaoId: 'c',
      quantidade: 2,
      subtotalCentavos: 1990,
    });
    expect(linhaDeItemV1({ categoriaId: 'k' })).toMatchObject({
      produtoId: '',
      categoriaId: 'k',
      quantidade: 0,
      subtotalCentavos: 0,
    });
  });

  it('promocaoDeLegado preserva a ordem numérica gravada', () => {
    expect(promocaoDeLegado({ ordem: 5 }).ordem).toBe(5);
    expect(promocaoDeLegado({ ordem: Number.NaN }).ordem).toBeUndefined();
  });
});
