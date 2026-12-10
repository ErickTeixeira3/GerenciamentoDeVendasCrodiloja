import { describe, expect, it } from 'vitest';

import { promocaoDeV1 } from './mapperV1';

describe('mapper v1 das promoções', () => {
  it('padrões do motor e listas inválidas', () => {
    expect(promocaoDeV1('pr', { nome: 'Leve 3', alvoIds: 'x', origemIds: ['todas'], valorDesconto: 5 })).toMatchObject({
      id: 'pr',
      nome: 'Leve 3',
      tipoAlvo: 'categoria',
      alvoIds: [],
      origemIds: null,
      modoAplicacao: 'lote',
      desconto: { modo: 'valor', centavos: 500 },
    });
  });
});
