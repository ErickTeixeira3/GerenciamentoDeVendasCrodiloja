import { describe, expect, it } from 'vitest';

import { montarSecoes, type SecaoDef } from './modulo';

const secao = (id: string, aba: string, ordem: number): SecaoDef<string> => ({
  id,
  aba,
  rotulo: `rotulo.${id}`,
  ordem,
  icone: 'icone',
});

describe('seções dos módulos (F4-T08.b; D-62, D-72)', () => {
  it('junta as seções de todos os módulos, na ordem do menu', () => {
    const secoes = montarSecoes([
      { id: 'b', secoes: [secao('vendas', 'vendas', 20)] },
      { id: 'a', secoes: [secao('pdv', 'pdv', 10), secao('extra', 'extra', 99)] },
    ]);
    expect(secoes.map((s) => s.id)).toEqual(['pdv', 'vendas', 'extra']);
  });

  it('id ou aba repetidos entre módulos são erro na montagem', () => {
    expect(() =>
      montarSecoes([
        { id: 'a', secoes: [secao('pdv', 'pdv', 10)] },
        { id: 'b', secoes: [secao('pdv', 'outra', 20)] },
      ]),
    ).toThrow('id repetido: "pdv"');
    expect(() =>
      montarSecoes([
        { id: 'a', secoes: [secao('pdv', 'pdv', 10)] },
        { id: 'b', secoes: [secao('outra', 'pdv', 20)] },
      ]),
    ).toThrow('aba repetido: "pdv"');
  });
});
