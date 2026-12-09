import { describe, expect, it } from 'vitest';
import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import { filtrarVendasV1, TODAS_AS_ORIGENS, type FiltroDeVendasV1 } from './filtroDeVendasV1';

const vendas = [
  {
    id: 'v1',
    origemId: 'feira',
    criadoEm: new Date(2026, 11, 1, 23, 59),
    itens: [{ produtoId: 'p1', categoriaId: 'antiga' }],
  },
  {
    id: 'v2',
    eventoId: 'loja',
    criadoEm: new Date(2026, 11, 2, 0, 0),
    itens: [
      { produtoId: 'sumiu', categoriaId: 'brincos', colecaoId: 'verao' },
      { categoriaId: 'x', colecaoId: 'y' },
    ],
  },
  { id: 'v3', origemId: 'loja', criadoEm: null, itens: [{ produtoId: 'p2' }] },
  { id: 'v4', origemId: 'loja', criadoEm: new Date(2026, 11, 3) },
];
const produtosAtuais = new Map([
  ['p1', { categoriaId: 'aneis', colecaoId: '' }],
  ['p2', { categoriaId: null, colecaoId: 'verao' }],
]);
const todos: FiltroDeVendasV1 = { origemId: TODAS_AS_ORIGENS, inicio: '', fim: '', categorias: [], colecoes: [] };
const filtrar = (f: Partial<FiltroDeVendasV1>) =>
  filtrarVendasV1(vendas, { ...todos, ...f }, produtosAtuais).map((v) => v.id);

describe('filtro da lista de vendas v1 (VENHIS-*; M11)', () => {
  it('origem pelo origemId ou pelo eventoId', () => {
    expect(filtrar({})).toEqual(['v1', 'v2', 'v3', 'v4']);
    expect(filtrar({ origemId: 'loja' })).toEqual(['v2', 'v3', 'v4']);
  });

  it('período inclusivo no fuso do aparelho; venda sem data passa', () => {
    expect(filtrar({ inicio: '2026-12-02', fim: '2026-12-02' })).toEqual(['v2', 'v3']);
    expect(filtrar({ fim: '2026-12-01' })).toEqual(['v1', 'v3']);
  });

  it('categoria e coleção do produto atual, senão da linha gravada (M11)', () => {
    expect(filtrar({ categorias: ['aneis'] })).toEqual(['v1']);
    expect(filtrar({ categorias: ['antiga'] })).toEqual([]);
    expect(filtrar({ categorias: ['brincos', SEM_CATEGORIA] })).toEqual(['v2', 'v3']);
    expect(filtrar({ colecoes: ['verao'] })).toEqual(['v2', 'v3']);
    expect(filtrar({ colecoes: [SEM_COLECAO] })).toEqual(['v1']);
  });
});
