import { describe, expect, it } from 'vitest';

import { montarAbas, type AbaDef, type SecaoDef } from './modulo';

const SECOES: SecaoDef<string>[] = [
  {
    id: 'produtos',
    aba: 'produtos',
    rotulo: 'r',
    ordem: 30,
    icone: 'i',
    subsecoes: { lista: 'produtos', estoque: 'estoque' },
  },
  { id: 'pdv', aba: 'pdv', rotulo: 'r', ordem: 10, icone: 'i' },
];
const aba = (secao: string, sub: string, ordem: number): AbaDef<string> => ({
  secao,
  sub,
  ordem,
  rotulo: `aba.${sub}`,
  carregarTela: async () => ({ default: sub }),
});

describe('abas das seções (F5-T05.a; D-62, D-73)', () => {
  it('junta as abas de módulos diferentes por seção, na ordem da barra', () => {
    const abas = montarAbas(
      [
        { id: 'estoque', secoes: [], abas: [aba('produtos', 'estoque', 20)] },
        { id: 'catalogo', secoes: [], abas: [aba('produtos', 'lista', 10)] },
      ],
      SECOES,
    );
    expect(abas.get('produtos')?.map((a) => a.sub)).toEqual(['lista', 'estoque']);
    expect(abas.get('pdv')).toBeUndefined();
  });

  it('seção desconhecida e aba repetida são erro na montagem', () => {
    expect(() => montarAbas([{ id: 'a', secoes: [], abas: [aba('nada', 'lista', 1)] }], SECOES)).toThrow(
      'seção desconhecida: "nada"',
    );
    expect(() =>
      montarAbas(
        [
          { id: 'a', secoes: [], abas: [aba('produtos', 'lista', 1)] },
          { id: 'b', secoes: [], abas: [aba('produtos', 'lista', 2)] },
        ],
        SECOES,
      ),
    ).toThrow('Aba repetida: "produtos/lista"');
  });
});
