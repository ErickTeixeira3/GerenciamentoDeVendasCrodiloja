// A promoção gravada → a promoção da venda (F6-T02; F13-T07: o caso veio de `dominio/promocoes.test.ts`, com o leitor).
import { describe, expect, it } from 'vitest';
import { promocaoDoDocumento } from './promocaoDoDocumento';

describe('promocaoDoDocumento', () => {
  it('converte promoção v2 com escopo, desconto e ordem', () => {
    expect(
      promocaoDoDocumento('pr1', {
        nome: 'Combo',
        ativo: true,
        tipoAlvo: 'categoria',
        alvoIds: ['c1'],
        quantidadeMinima: 3,
        modoAplicacao: 'atingiu',
        desconto: { modo: 'percentual', bp: 1000 },
        escopo: { lojaIds: null, origemIds: ['o1'] },
        ordem: 2,
      }),
    ).toEqual({
      id: 'pr1',
      nome: 'Combo',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: ['c1'],
      quantidadeMinima: 3,
      modoAplicacao: 'atingiu',
      desconto: { modo: 'percentual', bp: 1000 },
      origemIds: ['o1'],
      ordem: 2,
    });
    expect(promocaoDoDocumento('pr2', { desconto: { modo: 'valor', centavos: 500 } })).toMatchObject({
      origemIds: null,
      modoAplicacao: 'lote',
      desconto: { modo: 'valor', centavos: 500 },
    });
  });

  it('o modo que esta versão não conhece fica como está gravado, sem virar "lote" (AF-76)', () => {
    expect(promocaoDoDocumento('pr3', { modoAplicacao: 'leve3pague2' }).modoAplicacao).toBe('leve3pague2');
  });
});
