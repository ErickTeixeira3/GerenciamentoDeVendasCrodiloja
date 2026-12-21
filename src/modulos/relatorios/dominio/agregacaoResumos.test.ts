import { describe, expect, it } from 'vitest';

import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { centavos } from '@plataforma/dominio/dinheiro';
import {
  agregarResumosPorEstrategia,
  escolherEstrategiaDeIndicadores,
  rankingDeCategoriasDosResumos,
  resumoDeDados,
  ticketMedioDe,
} from './agregacaoResumos';

// `schemaVersao` 3 (F11-T06): o "sem regra" gravado; o subtotal de tabela (sem o desconto) não entra na conta (AF-07).
const DIA_1 = resumoDeDados({
  vendas: 2,
  itensQtd: 5,
  totalCentavos: 4300,
  subtotalTabelaCentavos: 9999,
  semRegraCentavos: 4800,
  porOrigem: {
    o1: { vendas: 1, itensQtd: 3, totalCentavos: 2300, subtotalTabelaCentavos: 9999, semRegraCentavos: 2300 },
    o2: { vendas: 1, itensQtd: 2, totalCentavos: 2000, subtotalTabelaCentavos: 9999, semRegraCentavos: 2500 },
  },
  porCategoria: {
    c1: { vendas: 2, itensQtd: 4, totalCentavos: 4000, subtotalTabelaCentavos: 9999, semRegraCentavos: 4500 },
    c2: { vendas: 1, itensQtd: 1, totalCentavos: 300, subtotalTabelaCentavos: 9999, semRegraCentavos: 300 },
  },
  porColecao: {
    k1: { vendas: 1, itensQtd: 2, totalCentavos: 2000, subtotalTabelaCentavos: 9999, semRegraCentavos: 2000 },
  },
});

const DIA_2 = resumoDeDados({
  vendas: 1,
  itensQtd: 1,
  totalCentavos: 1000,
  subtotalTabelaCentavos: 1000,
  semRegraCentavos: 1000,
  porCategoria: {
    c1: { vendas: 1, itensQtd: 1, totalCentavos: 1000, subtotalTabelaCentavos: 1000, semRegraCentavos: 1000 },
    c3: { vendas: 1, itensQtd: 0, totalCentavos: 0, subtotalTabelaCentavos: 0, semRegraCentavos: 0 },
  },
});

describe('agregacaoResumos (F9-T02, F9-T03)', () => {
  it('escolhe estratégia de acordo com o filtro (resumo direto, count ou local)', () => {
    expect(escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: [] })).toEqual({
      modo: 'resumoTotal',
      precisaCountServidor: false,
    });
    expect(escolherEstrategiaDeIndicadores({ origemId: 'o1', categorias: [], colecoes: [] })).toEqual({
      modo: 'resumoPorOrigem',
      origemId: 'o1',
      precisaCountServidor: false,
    });
    expect(escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: ['c1'], colecoes: [] })).toEqual({
      modo: 'resumoPorCategoria',
      ids: ['c1'],
      precisaCountServidor: false,
    });
    expect(
      escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: ['c1', 'c2'], colecoes: [] }),
    ).toEqual({
      modo: 'resumoPorCategoria',
      ids: ['c1', 'c2'],
      precisaCountServidor: true,
    });
    expect(escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: ['k1'] })).toEqual({
      modo: 'resumoPorColecao',
      ids: ['k1'],
      precisaCountServidor: false,
    });
    expect(
      escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: ['k1', 'k2'] }),
    ).toEqual({
      modo: 'resumoPorColecao',
      ids: ['k1', 'k2'],
      precisaCountServidor: true,
    });
    expect(escolherEstrategiaDeIndicadores({ origemId: 'o1', categorias: ['c1'], colecoes: [] }).modo).toBe('local');
    expect(
      escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: [SEM_CATEGORIA], colecoes: [] }).modo,
    ).toBe('local');
    expect(
      escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: [SEM_COLECAO] }).modo,
    ).toBe('local');
    expect(
      escolherEstrategiaDeIndicadores({ origemId: TODAS_AS_ORIGENS, categorias: ['c1'], colecoes: ['k1'] }).modo,
    ).toBe('local');
  });

  it('agrega totais, por origem, por categoria e por coleção e calcula ticket', () => {
    expect(agregarResumosPorEstrategia([DIA_1, DIA_2], { modo: 'resumoTotal', precisaCountServidor: false })).toEqual({
      faturamentoCentavos: 5300,
      semRegraCentavos: 5800,
      pedidos: 3,
      itens: 6,
    });
    expect(
      agregarResumosPorEstrategia([DIA_1, DIA_2], {
        modo: 'resumoPorOrigem',
        origemId: 'o2',
        precisaCountServidor: false,
      }),
    ).toEqual({
      faturamentoCentavos: 2000,
      semRegraCentavos: 2500,
      pedidos: 1,
      itens: 2,
    });
    expect(
      agregarResumosPorEstrategia([DIA_1, DIA_2], {
        modo: 'resumoPorCategoria',
        ids: ['c1', 'c2'],
        precisaCountServidor: true,
      }),
    ).toEqual({
      faturamentoCentavos: 5300,
      semRegraCentavos: 5800,
      pedidos: 4,
      itens: 6,
    });
    expect(
      agregarResumosPorEstrategia([DIA_1, DIA_2], {
        modo: 'resumoPorColecao',
        ids: ['k1'],
        precisaCountServidor: false,
      }),
    ).toEqual({
      faturamentoCentavos: 2000,
      semRegraCentavos: 2000,
      pedidos: 1,
      itens: 2,
    });
    expect(ticketMedioDe(centavos(5300), 3)).toBe(1767);
    expect(ticketMedioDe(centavos(0), 0)).toBe(0);
  });

  it('resumo de schemaVersao 2, sem semRegraCentavos (antes do recálculo): o "sem regra" é o total (D-64)', () => {
    const v2 = resumoDeDados({
      vendas: 1,
      itensQtd: 2,
      totalCentavos: 1800,
      subtotalTabelaCentavos: 2500,
      porOrigem: { o1: { vendas: 1, itensQtd: 2, totalCentavos: 1800, subtotalTabelaCentavos: 2500 } },
      semCategoria: { vendas: 1, itensQtd: 2, totalCentavos: 1800, subtotalTabelaCentavos: 2500 },
    });
    expect(v2.semRegraCentavos).toBe(1800);
    expect(v2.porOrigem['o1']?.semRegraCentavos).toBe(1800);
    expect(v2.semCategoria.semRegraCentavos).toBe(1800);
    expect(agregarResumosPorEstrategia([v2, DIA_2], { modo: 'resumoTotal', precisaCountServidor: false })).toEqual({
      faturamentoCentavos: 2800,
      semRegraCentavos: 2800,
      pedidos: 2,
      itens: 3,
    });
  });

  it('normaliza dados parciais/inválidos e calcula ranking de categorias', () => {
    const vazio = resumoDeDados({
      vendas: 'x',
      porOrigem: null,
      porCategoria: { c1: { itensQtd: 'bad' } },
    });
    expect(vazio.vendas).toBe(0);
    expect(vazio.porCategoria['c1']?.itensQtd).toBe(0);
    expect(rankingDeCategoriasDosResumos([DIA_1, DIA_2])).toEqual({ c1: 5, c2: 1 });
  });
});
