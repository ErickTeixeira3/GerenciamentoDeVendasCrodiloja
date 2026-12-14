import { describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import {
  consultarEstoqueV1,
  depositoPadraoV1,
  estoqueDoProdutoDeLegado,
  ordenarDepositosV1,
  resumoDoDepositoV1,
  valorEmEstoqueV1,
  type EstoqueDoProdutoV1,
} from './estoqueV1';
import {
  diferencaDaEdicaoV1,
  planejarAjusteV1,
  planejarBaixaDaVendaV1,
  planejarDefinicaoV1,
  planejarEdicaoV1,
  planejarEstornoV1,
  planejarReposicaoV1,
} from './movimentosV1';

// Legado 10; a loja (padrão) não tem entrada; a feira tem 3.
const comFeira = estoqueDoProdutoDeLegado({ estoque: 10, estoquePorDeposito: { feira: 3 } });
const semEntradas = estoqueDoProdutoDeLegado({ estoque: '7' });

describe('consulta de estoque v1 (A2)', () => {
  it('lê o documento de hoje', () => {
    expect(estoqueDoProdutoDeLegado({ estoque: 'x', estoquePorDeposito: { a: '2', b: null } })).toEqual({
      legado: 0,
      porDeposito: { a: 2, b: 0 },
    });
    expect(estoqueDoProdutoDeLegado(null)).toEqual({ legado: 0, porDeposito: {} });
  });

  it('todos os depósitos: soma as entradas e ignora o implícito do padrão (A2); sem entradas, o legado', () => {
    expect(consultarEstoqueV1(comFeira, 'all', 'loja')).toBe(3);
    expect(consultarEstoqueV1(comFeira, null)).toBe(3);
    expect(consultarEstoqueV1(semEntradas, 'all')).toBe(7);
  });

  it('um depósito: a entrada; o padrão sem entrada mostra o legado menos os outros; outro sem entrada, 0', () => {
    expect(consultarEstoqueV1(comFeira, 'feira', 'loja')).toBe(3);
    expect(consultarEstoqueV1(comFeira, 'loja', 'loja')).toBe(7);
    expect(
      consultarEstoqueV1(estoqueDoProdutoDeLegado({ estoque: 1, estoquePorDeposito: { feira: 3 } }), 'loja', 'loja'),
    ).toBe(0);
    expect(consultarEstoqueV1(comFeira, 'loja', null)).toBe(0);
    expect(consultarEstoqueV1(null, 'loja', 'loja')).toBe(0);
  });

  it('depósito padrão, ordem dos depósitos, valor em estoque e resumo do depósito', () => {
    const depositos = [
      { id: 'b', nome: 'Feira', padrao: false },
      { id: 'a', nome: 'Ateliê', padrao: false },
      { id: 'c', nome: 'Loja', padrao: true },
    ];
    expect(depositoPadraoV1(depositos)?.id).toBe('c');
    expect(depositoPadraoV1(depositos.slice(0, 2))?.id).toBe('b');
    expect(depositoPadraoV1([])).toBeNull();
    expect(ordenarDepositosV1(depositos).map((d) => d.id)).toEqual(['c', 'a', 'b']);
    expect(ordenarDepositosV1([{ id: 'x' }, { id: 'y', padrao: true }]).map((d) => d.id)).toEqual(['y', 'x']);
    expect(ordenarDepositosV1([{ id: 'y', padrao: true }, { id: 'x' }, { id: 'w' }]).map((d) => d.id)).toEqual([
      'y',
      'x',
      'w',
    ]);

    const negativo = estoqueDoProdutoDeLegado({ estoque: -2 });
    const produtos = [
      { ativo: true, precoCentavos: centavos(1000), estoque: comFeira },
      { ativo: true, precoCentavos: centavos(500), estoque: negativo },
      { ativo: false, precoCentavos: centavos(9999), estoque: semEntradas },
    ];
    expect(valorEmEstoqueV1(produtos, 'loja', 'loja')).toBe(7000);
    // Estoque fracionado do app antigo: arredondado ao centavo, sem lançar erro (R-0117).
    const fracionado = estoqueDoProdutoDeLegado({ estoque: 2.5 });
    expect(valorEmEstoqueV1([{ ativo: true, precoCentavos: centavos(333), estoque: fracionado }], null, null)).toBe(
      833,
    );
    expect(resumoDoDepositoV1([comFeira, negativo, semEntradas], 'loja', 'loja')).toEqual({
      produtosComEstoque: 2,
      unidades: 14,
    });
  });
});

describe('planejamento das escritas v1 (A1, M3)', () => {
  const estoques = new Map<string, EstoqueDoProdutoV1>([
    ['p1', comFeira],
    ['p2', semEntradas],
  ]);

  it('venda: item a item; depósito com entrada incrementa, sem entrada grava legado − qtd; sem depósito, só o total', () => {
    const linhas = [
      { produtoId: 'p1', quantidade: 2 },
      { produtoId: 'p2', quantidade: 0 },
      { produtoId: '', quantidade: 5 },
      { produtoId: 'novo', quantidade: '3' },
    ];
    expect(planejarBaixaDaVendaV1(linhas, 'feira', estoques)).toEqual([
      {
        produtoId: 'p1',
        total: { tipo: 'somar', valor: -2 },
        deposito: { depositoId: 'feira', escrita: { tipo: 'somar', valor: -2 } },
      },
      {
        produtoId: 'p2',
        total: { tipo: 'somar', valor: -1 },
        deposito: { depositoId: 'feira', escrita: { tipo: 'definir', valor: 6 } },
      },
      {
        produtoId: 'novo',
        total: { tipo: 'somar', valor: -3 },
        deposito: { depositoId: 'feira', escrita: { tipo: 'somar', valor: -3 } },
      },
    ]);
    expect(planejarBaixaDaVendaV1([{ produtoId: 'p1', quantidade: 1 }], null, estoques)).toEqual([
      { produtoId: 'p1', total: { tipo: 'somar', valor: -1 }, deposito: null },
    ]);
  });

  it('edição: a prévia e a escrita usam a mesma diferença; produto que sumiu fica de fora', () => {
    const originais = [
      { produtoId: 'p1', nome: 'Camiseta', quantidade: 2 },
      { produtoId: 'p1', nome: 'Camiseta', quantidade: 1 },
      { produtoId: 'p2', quantidade: 1 },
      { produtoId: 'p3', nome: 'Meia', quantidade: 1 },
      { produtoId: '', quantidade: 9 },
    ];
    const novas = [
      { produtoId: 'p1', nome: 'Camiseta', quantidade: 3 },
      { produtoId: 'p2', quantidade: 0 },
      { produtoId: 'sumiu', nome: 'Boné', quantidade: 2 },
    ];
    const diferencas = diferencaDaEdicaoV1(originais, novas);
    expect(diferencas).toEqual([
      { produtoId: 'p2', nome: 'Produto', quantidadeOriginal: 1, quantidadeNova: 0, delta: 1 },
      { produtoId: 'p3', nome: 'Meia', quantidadeOriginal: 1, quantidadeNova: 0, delta: 1 },
      { produtoId: 'sumiu', nome: 'Boné', quantidadeOriginal: 0, quantidadeNova: 2, delta: -2 },
    ]);
    expect(planejarEdicaoV1(diferencas, 'loja', estoques)).toEqual([
      {
        produtoId: 'p2',
        total: { tipo: 'somar', valor: 1 },
        deposito: { depositoId: 'loja', escrita: { tipo: 'definir', valor: 8 } },
      },
    ]);
  });

  it('cancelamento: devolve só linhas com produto existente e quantidade positiva', () => {
    const linhas = [
      { produtoId: 'p1', quantidade: 2 },
      { produtoId: 'p2', quantidade: 0 },
      { produtoId: 'sumiu', quantidade: 1 },
      { produtoId: '', quantidade: 1 },
    ];
    expect(planejarEstornoV1(linhas, 'feira', estoques)).toEqual([
      {
        produtoId: 'p1',
        total: { tipo: 'somar', valor: 2 },
        deposito: { depositoId: 'feira', escrita: { tipo: 'somar', valor: 2 } },
      },
    ]);
  });

  it('aba Produtos: definir, ajustar e repor com a base que a tela mostra (M3)', () => {
    const tela = { depositoId: 'loja', padraoId: 'loja' };
    expect(planejarDefinicaoV1('p1', 12, comFeira, tela)).toEqual({
      produtoId: 'p1',
      total: { tipo: 'somar', valor: 5 },
      deposito: { depositoId: 'loja', escrita: { tipo: 'definir', valor: 12 } },
    });
    expect(planejarDefinicaoV1('p1', 12, comFeira, { depositoId: 'all', padraoId: 'loja' })).toEqual({
      produtoId: 'p1',
      total: { tipo: 'definir', valor: 12 },
      deposito: null,
    });
    expect(planejarAjusteV1('p1', 1, comFeira, tela).deposito).toEqual({
      depositoId: 'loja',
      escrita: { tipo: 'definir', valor: 8 },
    });
    expect(planejarAjusteV1('p1', -1, comFeira, { depositoId: 'feira', padraoId: 'loja' }).deposito?.escrita).toEqual({
      tipo: 'somar',
      valor: -1,
    });
    expect(planejarAjusteV1('p1', 1, comFeira, { depositoId: null, padraoId: 'loja' })).toEqual({
      produtoId: 'p1',
      total: { tipo: 'somar', valor: 1 },
      deposito: null,
    });
    expect(
      planejarReposicaoV1(
        [
          { produtoId: 'p1', quantidade: 4 },
          { produtoId: 'nao-carregado', quantidade: '2' },
          { produtoId: 'p2', quantidade: 0 },
          { produtoId: 'p2', quantidade: 'x' },
          { produtoId: '', quantidade: 1 },
        ],
        estoques,
        tela,
      ).map((m) => m.deposito?.escrita),
    ).toEqual([
      { tipo: 'definir', valor: 11 },
      { tipo: 'definir', valor: 2 },
    ]);
  });
});
