import { describe, expect, it } from 'vitest';

import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import {
  calcularIndicadoresDoHistorico,
  diferencaGravadaDaVenda,
  diferencaGravadaDoItem,
  filtrarVendasGravadas,
  type VendaDoHistorico,
} from './historicoV2';

const venda = (overrides: Partial<VendaDoHistorico> = {}): VendaDoHistorico => ({
  id: 'v1',
  origemId: 'o1',
  registradaEm: new Date(2026, 11, 10, 12, 0),
  subtotalCentavos: 2600,
  descontoCentavos: 0,
  totalCentavos: 2600,
  taxaCentavos: 100,
  comissaoCentavos: 260,
  categoriaIds: ['c1'],
  colecaoIds: [],
  semCategoria: false,
  semColecao: true,
  itens: [
    {
      produtoId: 'p1',
      nome: 'Botton',
      quantidade: 2,
      categoriaId: 'c1',
      categoriaNome: 'Bottons',
      colecaoId: 'k1',
      colecaoNome: 'Aurora',
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 800,
      subtotalCentavos: 1600,
      descontoAlocadoCentavos: 0,
      totalCentavos: 1600,
      custoUnitarioCentavos: 400,
    },
    {
      produtoId: 'p2',
      nome: 'Chaveiro',
      quantidade: 1,
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 1000,
      subtotalCentavos: 1000,
      descontoAlocadoCentavos: 0,
      totalCentavos: 1000,
      custoUnitarioCentavos: 300,
    },
  ],
  ...overrides,
});

describe('historicoV2 (F7-T06; M11, D-13, D-29, D-30)', () => {
  it('filtra apenas pelo retrato gravado (origem, período, categoria e coleção, incluindo sem categoria/coleção)', () => {
    const vendas = [
      venda({ id: 'v1' }),
      venda({
        id: 'v2',
        origemId: 'o2',
        registradaEm: new Date(2026, 10, 1, 10, 0),
        itens: [],
        categoriaIds: [],
        semCategoria: true,
        colecaoIds: ['k2'],
        semColecao: false,
      }),
    ];

    expect(
      filtrarVendasGravadas(vendas, { origemId: 'ALL', inicio: '', fim: '', categorias: ['c1'], colecoes: ['k1'] }).map(
        (v) => v.id,
      ),
    ).toEqual(['v1']);

    expect(
      filtrarVendasGravadas(vendas, {
        origemId: 'o2',
        inicio: '2026-11-01',
        fim: '2026-11-02',
        categorias: [SEM_CATEGORIA],
        colecoes: ['k2'],
      }).map((v) => v.id),
    ).toEqual(['v2']);

    expect(
      filtrarVendasGravadas(vendas, {
        origemId: 'ALL',
        inicio: '',
        fim: '',
        categorias: [SEM_CATEGORIA],
        colecoes: [SEM_COLECAO],
      }).map((v) => v.id),
    ).toEqual(['v1']);

    const vendasOrfas = [
      venda({ id: 'vo1', itens: [{ produtoId: 'p1', quantidade: 1, categoriaId: 'apagada', colecaoId: 'sumida' }] }),
      venda({
        id: 'vo2',
        itens: [],
        categoriaIds: ['apagada'],
        semCategoria: false,
        colecaoIds: ['k1'],
        semColecao: false,
      }),
      venda({
        id: 'vo3',
        itens: [],
        categoriaIds: ['c1'],
        semCategoria: false,
        colecaoIds: ['sumida'],
        semColecao: false,
      }),
    ];
    const validos = { categorias: new Set(['c1']), colecoes: new Set(['k1']) };
    expect(
      filtrarVendasGravadas(vendasOrfas, {
        origemId: 'ALL',
        inicio: '',
        fim: '',
        categorias: [SEM_CATEGORIA],
        colecoes: [],
        validos,
      }).map((v) => v.id),
    ).toEqual(['vo1', 'vo2']);
    expect(
      filtrarVendasGravadas(vendasOrfas, {
        origemId: 'ALL',
        inicio: '',
        fim: '',
        categorias: [],
        colecoes: [SEM_COLECAO],
        validos,
      }).map((v) => v.id),
    ).toEqual(['vo1', 'vo3']);
  });

  it('diferencaGravada risca regra mais barata e NÃO risca regra mais cara nem igual', () => {
    const barata = diferencaGravadaDoItem({
      quantidade: 2,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 800,
      subtotalCentavos: 1600,
    });
    expect(barata).toEqual({
      temDiferenca: true,
      subtotalOriginalCentavos: 2000,
      subtotalPraticadoCentavos: 1600,
    });

    const cara = diferencaGravadaDoItem({
      quantidade: 2,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 1200,
      subtotalCentavos: 2400,
    });
    expect(cara).toEqual({
      temDiferenca: false,
      subtotalOriginalCentavos: 2000,
      subtotalPraticadoCentavos: 2400,
    });

    expect(
      diferencaGravadaDaVenda(
        venda({
          totalCentavos: 2400,
          itens: [{ quantidade: 2, precoTabelaCentavos: 1000, precoUnitarioCentavos: 1200, subtotalCentavos: 2400 }],
        }),
      ),
    ).toEqual({ temDiferenca: false, totalSemRegraCentavos: 2000 });

    expect(diferencaGravadaDaVenda(venda({ totalCentavos: 2600 }))).toEqual({
      temDiferenca: true,
      totalSemRegraCentavos: 3000,
    });
  });

  it('KPIs usam tabela gravada, descontam comissão no lucro (D-30), respeitam custo.ver (D-29) e filtram por item', () => {
    const v = venda();
    const semFiltroComCusto = calcularIndicadoresDoHistorico([v], { categorias: [], colecoes: [] }, { veCusto: true });
    // faturamento 2600, semRegra 3000, custo = 2*400 + 1*300 = 1100, taxa = 100, comissao = 260 -> lucro = 1140
    expect(semFiltroComCusto).toEqual({
      faturamentoCentavos: 2600,
      semRegraCentavos: 3000,
      ticketCentavos: 2600,
      pedidos: 1,
      itens: 3,
      lucroCentavos: 1140,
    });

    const semCusto = calcularIndicadoresDoHistorico([v], { categorias: [], colecoes: [] }, { veCusto: false });
    expect(semCusto.lucroCentavos).toBeNull();

    // Com filtro em c1: entra só Botton (total 1600, semRegra 2000, qtd 2, custo 800).
    // Taxa 100 e comissão 260 alocadas por [1600, 1000]: taxa(62, 38), comissao(160, 100) -> lucro = 1600 - 800 - 62 - 160 = 578.
    const soC1 = calcularIndicadoresDoHistorico([v], { categorias: ['c1'], colecoes: [] }, { veCusto: true });
    expect(soC1).toEqual({
      faturamentoCentavos: 1600,
      semRegraCentavos: 2000,
      ticketCentavos: 1600,
      pedidos: 1,
      itens: 2,
      lucroCentavos: 578,
    });
  });

  it('sem preço de tabela, vale o praticado; sem subtotal, o preço vezes a quantidade', () => {
    expect(diferencaGravadaDoItem({ quantidade: 3, precoUnitarioCentavos: 250 })).toEqual({
      temDiferenca: false,
      subtotalOriginalCentavos: 750,
      subtotalPraticadoCentavos: 750,
    });
    expect(diferencaGravadaDoItem({ quantidade: 2, precoUnitarioCentavos: 600, precoTabelaCentavos: 700 })).toEqual({
      temDiferenca: true,
      subtotalOriginalCentavos: 1400,
      subtotalPraticadoCentavos: 1200,
    });
  });

  it('venda de total zero ao filtrar por item: valem a tabela e o custo gravados; sem vendas, tudo zero', () => {
    const vZerada: VendaDoHistorico = {
      id: 'zerada',
      origemId: 'o1',
      registradaEm: new Date(2026, 11, 5, 10, 0),
      totalCentavos: 0,
      taxaCentavos: 0,
      comissaoCentavos: 0,
      itens: [
        {
          produtoId: 'p1',
          quantidade: 1,
          categoriaId: 'c1',
          precoTabelaCentavos: 1000,
          precoUnitarioCentavos: 0,
          subtotalCentavos: 0,
          custoUnitarioCentavos: 200,
        },
      ],
    };
    const res = calcularIndicadoresDoHistorico([vZerada], { categorias: ['c1'], colecoes: [] }, { veCusto: true });
    expect(res).toEqual({
      faturamentoCentavos: 0,
      semRegraCentavos: 1000,
      ticketCentavos: 0,
      pedidos: 1,
      itens: 1,
      lucroCentavos: -200,
    });
    expect(calcularIndicadoresDoHistorico([], { categorias: [], colecoes: [] }, { veCusto: true })).toEqual({
      faturamentoCentavos: 0,
      semRegraCentavos: 0,
      ticketCentavos: 0,
      pedidos: 0,
      itens: 0,
      lucroCentavos: 0,
    });
  });
  it('campos em centavos ausentes valem zero, e a venda sem itens passa pelas contas (a venda listada sempre os traz)', () => {
    const semNada: VendaDoHistorico = { id: 'vazia', origemId: 'o1' };
    expect(diferencaGravadaDaVenda(semNada)).toEqual({ temDiferenca: false, totalSemRegraCentavos: 0 });
    expect(diferencaGravadaDoItem({ precoUnitarioCentavos: 500 })).toEqual({
      temDiferenca: false,
      subtotalOriginalCentavos: 0,
      subtotalPraticadoCentavos: 0,
    });
    expect(
      filtrarVendasGravadas([semNada], { origemId: 'ALL', inicio: '', fim: '', categorias: ['c1'], colecoes: [] }),
    ).toEqual([]);
    // Sem quantidade, sem total e sem o total da linha: o desconto da venda é alocado, e tudo dá zero.
    const semQuantidade: VendaDoHistorico = {
      id: 'sem-quantidade',
      origemId: 'o1',
      descontoCentavos: 100,
      itens: [{ categoriaId: 'c1', precoUnitarioCentavos: 500, custoUnitarioCentavos: 200 }],
    };
    const zeros = {
      faturamentoCentavos: 0,
      semRegraCentavos: 0,
      ticketCentavos: 0,
      pedidos: 2,
      itens: 0,
      lucroCentavos: 0,
    };
    const vendas = [semNada, semQuantidade];
    expect(calcularIndicadoresDoHistorico(vendas, { categorias: [], colecoes: [] }, { veCusto: true })).toEqual(zeros);
    expect(calcularIndicadoresDoHistorico(vendas, { categorias: ['c1'], colecoes: [] }, { veCusto: true })).toEqual(
      zeros,
    );
  });
});
