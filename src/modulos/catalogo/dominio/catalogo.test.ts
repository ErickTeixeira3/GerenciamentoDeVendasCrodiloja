import { describe, expect, it } from 'vitest';
import {
  agruparCatalogoDoPdvV1,
  agruparProdutosV1,
  casaComFiltroV1,
  contarVendasPorCategoriaV1,
  filtrarEstoqueV1,
  filtrarProdutosV1,
  opcoesDoFiltroV1,
  ordenarCategoriasPorVendasV1,
  produtosAtivosV1,
  SEM_CATEGORIA,
  SEM_COLECAO,
} from './catalogoV1';

const categorias = [
  { id: 'aneis', nome: 'Anéis' },
  { id: 'brincos', nome: 'Brincos' },
  { id: 'vazia', nome: 'Vazia' },
];
const colecoes = [{ id: 'verao', nome: 'Verão' }, { id: 'sem-nome' }];
const produtos = [
  { id: 'p1', nome: 'Anel Sol', categoriaId: 'aneis', colecaoId: 'verao' },
  { id: 'p2', nome: 'brinco Lua', categoriaId: 'brincos', colecaoId: '' },
  { id: 'p3', nome: 'Colar', categoriaId: 'excluida', colecaoId: 'verao', ativo: false },
  { id: 'p4', nome: 'Pulseira', categoriaId: null, colecaoId: 'apagada' },
  { id: 'p5', nome: 'Anel Mar', categoriaId: 'aneis' },
];
const ids = <T extends { id: string }>(lista: readonly T[]) => lista.map((x) => x.id);

describe('agrupamento da aba Produtos (PROD-*)', () => {
  it('por categoria: na ordem da lista, "Sem Categoria" por último com os órfãos, subgrupos por coleção', () => {
    const grupos = agruparProdutosV1(produtos, categorias, colecoes);
    expect(grupos.map((g) => [g.id, g.nome, g.total])).toEqual([
      ['aneis', 'Anéis', 2],
      ['brincos', 'Brincos', 1],
      [SEM_CATEGORIA, 'Sem Categoria', 2],
    ]);
    expect(grupos[0]?.subgrupos.map((s) => [s.id, s.nome, ids(s.produtos)])).toEqual([
      ['verao', 'Verão', ['p1']],
      [SEM_COLECAO, 'Geral / Sem Coleção', ['p5']],
    ]);
    expect(grupos[2]?.subgrupos.map((s) => [s.id, ids(s.produtos)])).toEqual([
      ['verao', ['p3']],
      [SEM_COLECAO, ['p4']],
    ]);
  });

  it('por coleção: o espelho, com as categorias nos subgrupos; sem órfãos, sem o grupo "sem"', () => {
    const grupos = agruparProdutosV1(produtos, categorias, colecoes, 'colecao');
    expect(grupos.map((g) => [g.id, g.total])).toEqual([
      ['verao', 2],
      [SEM_COLECAO, 3],
    ]);
    expect(grupos[1]?.subgrupos.map((s) => s.id)).toEqual(['aneis', 'brincos', SEM_CATEGORIA]);
    expect(agruparProdutosV1([produtos[0]!], categorias, colecoes)[0]?.subgrupos.map((s) => s.id)).toEqual(['verao']);
    expect(agruparProdutosV1([{ id: 'x', colecaoId: 'sem-nome' }], [], colecoes, 'colecao')[0]?.nome).toBe('');
  });
});

describe('filtros (PROD-*, EST-*; M13 corrigido)', () => {
  const validos = { categorias: new Set(categorias.map((c) => c.id)), colecoes: new Set(colecoes.map((c) => c.id)) };

  it('"Sem categoria" / "Sem coleção" unificado: sem id ou com id órfão quando validos é informado', () => {
    expect(casaComFiltroV1('excluida', [SEM_CATEGORIA], SEM_CATEGORIA)).toBe(false);
    expect(casaComFiltroV1('excluida', [SEM_CATEGORIA], SEM_CATEGORIA, validos.categorias)).toBe(true);
    expect(casaComFiltroV1('aneis', [SEM_CATEGORIA], SEM_CATEGORIA, validos.categorias)).toBe(false);
    expect(casaComFiltroV1(null, [SEM_CATEGORIA], SEM_CATEGORIA)).toBe(true);
    expect(casaComFiltroV1('aneis', [], SEM_CATEGORIA)).toBe(true);
    expect(ids(filtrarProdutosV1(produtos, { termo: ' ANEL ', categorias: [], colecoes: [] }))).toEqual(['p1', 'p5']);
    expect(
      ids(filtrarProdutosV1(produtos, { termo: '', categorias: ['brincos', SEM_CATEGORIA], colecoes: [] })),
    ).toEqual(['p2', 'p4']);
    expect(
      ids(filtrarProdutosV1(produtos, { termo: '', categorias: ['brincos', SEM_CATEGORIA], colecoes: [] }, validos)),
    ).toEqual(['p2', 'p3', 'p4']);
    expect(ids(filtrarProdutosV1(produtos, { termo: '', categorias: [], colecoes: [SEM_COLECAO] }, validos))).toEqual([
      'p2',
      'p4',
      'p5',
    ]);
    expect(ids(filtrarProdutosV1([{ id: 'x' }], { termo: 'a', categorias: [], colecoes: [] }))).toEqual([]);
  });

  it('aba Estoque: situação só com um marcado; nível só com 1 ou 2 marcados e respeita validos', () => {
    const estoque: Record<string, number> = { p1: 3, p2: 0, p3: -1, p4: 0, p5: 2 };
    const filtrar = (marcados: string[]) =>
      ids(filtrarEstoqueV1(produtos, { termo: '', categorias: [], colecoes: [], marcados }, (p) => estoque[p.id] ?? 0));
    expect(filtrar([])).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(filtrar(['inativos'])).toEqual(['p3']);
    expect(filtrar(['ativos'])).toEqual(['p1', 'p2', 'p4', 'p5']);
    expect(filtrar(['ativos', 'inativos', 'com_estoque', 'zerados', 'negativos'])).toHaveLength(5);
    expect(filtrar(['zerados', 'negativos'])).toEqual(['p2', 'p3', 'p4']);
    expect(filtrar(['com_estoque'])).toEqual(['p1', 'p5']);
    expect(filtrar(['brincos-nao'])).toHaveLength(5);
    expect(
      ids(
        filtrarEstoqueV1(
          produtos,
          { termo: '', categorias: [SEM_CATEGORIA], colecoes: [], marcados: ['inativos'] },
          () => 0,
          validos,
        ),
      ),
    ).toEqual(['p3']);
    expect(
      ids(filtrarEstoqueV1(produtos, { termo: 'colar', categorias: [], colecoes: [], marcados: ['ativos'] }, () => 0)),
    ).toEqual([]);
  });

  it('opções dos seletores: a sentinela por último', () => {
    expect(opcoesDoFiltroV1(colecoes, 'colecao')).toEqual([
      { id: 'verao', label: 'Verão' },
      { id: 'sem-nome', label: '' },
      { id: SEM_COLECAO, label: 'Sem coleção' },
    ]);
    expect(opcoesDoFiltroV1([], 'categoria')).toEqual([{ id: SEM_CATEGORIA, label: 'Sem categoria' }]);
  });
});

describe('catálogo do PDV (PDVCAT-*)', () => {
  const agora = new Date(2026, 11, 9, 12, 0);
  const vendas = [
    {
      criadoEm: new Date(2026, 10, 1),
      itens: [
        { produtoId: 'p2', quantidade: 3 },
        { produtoId: 'p1', categoriaId: 'aneis', quantidade: '2' },
      ],
    },
    { criadoEm: { seconds: new Date(2026, 5, 1).getTime() / 1000 }, itens: [{ produtoId: 'p1', quantidade: 50 }] },
    { criadoEm: null, itens: [{ produtoId: 'p1', quantidade: 50 }] },
    { criadoEm: new Date(2026, 11, 1), itens: [{ produtoId: 'p9' }, { categoriaId: 'brincos' }, { quantidade: 1 }] },
    { criadoEm: new Date(2026, 11, 2) },
  ];
  const categoriaDoProduto = new Map(produtos.map((p) => [p.id, p.categoriaId ?? '']));

  it('ranking dos últimos 6 meses e ordem das categorias', () => {
    const vendidas = contarVendasPorCategoriaV1(vendas, categoriaDoProduto, agora);
    expect(vendidas).toEqual({ brincos: 3, aneis: 2 });
    expect(ids(ordenarCategoriasPorVendasV1(categorias, vendidas))).toEqual(['brincos', 'aneis', 'vazia']);
    expect(ids(ordenarCategoriasPorVendasV1([{ id: 'b', nome: 'b' }, { id: 'a' }], {}))).toEqual(['a', 'b']);
  });

  it('grupos: categorias selecionadas, produtos por nome, "Outros" por último', () => {
    const ativos = produtosAtivosV1(produtos);
    expect(ids(ativos)).toEqual(['p1', 'p2', 'p4', 'p5']);
    const grupos = agruparCatalogoDoPdvV1(ativos, categorias, '', []);
    expect(grupos.map((g) => [g.id, g.nome, ids(g.produtos)])).toEqual([
      ['aneis', 'Anéis', ['p5', 'p1']],
      ['brincos', 'Brincos', ['p2']],
      ['uncategorized', 'Outros', ['p4']],
    ]);
    expect(ids(agruparCatalogoDoPdvV1(ativos, categorias, 'lua', []))).toEqual(['brincos']);
    expect(ids(agruparCatalogoDoPdvV1(ativos, categorias, '', ['brincos']))).toEqual(['brincos']);
    expect(ids(agruparCatalogoDoPdvV1(ativos, categorias, '', ['uncategorized']))).toEqual(['uncategorized']);
    expect(agruparCatalogoDoPdvV1([{ id: 'x', categoriaId: 'c' }], [{ id: 'c' }], '', [])[0]?.nome).toBe('');
  });
});
