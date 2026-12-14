import { describe, expect, it } from 'vitest';

import { montarSecoes, type SecaoDef } from './modulo';

const secao = (id: string, ordem: number): SecaoDef<string> => ({
  id,
  rotulo: `rotulo.${id}`,
  ordem,
  icone: 'icone',
});

describe('seções dos módulos (F4-T08.b; D-62, D-72)', () => {
  it('junta as seções de todos os módulos, na ordem do menu', () => {
    const secoes = montarSecoes([
      { id: 'b', secoes: [secao('vendas', 20)] },
      { id: 'a', secoes: [secao('pdv', 10), secao('extra', 99)] },
    ]);
    expect(secoes.map((s) => s.id)).toEqual(['pdv', 'vendas', 'extra']);
  });

  it('id repetido entre módulos é erro na montagem', () => {
    expect(() =>
      montarSecoes([
        { id: 'a', secoes: [secao('pdv', 10)] },
        { id: 'b', secoes: [secao('pdv', 20)] },
      ]),
    ).toThrow('id repetido: "pdv"');
  });
});
