import { describe, expect, it } from 'vitest';

import { ESTOQUE_AJUSTADO, EVENTOS_DO_ESTOQUE } from './eventos';

const auditoria = (dados: Parameters<typeof ESTOQUE_AJUSTADO.criar>[1]) =>
  ESTOQUE_AJUSTADO.criar('p1', dados).auditoriaV1;

describe('EstoqueAjustado (v1, no formato de auditoria de hoje)', () => {
  it('definição manual, com e sem depósito', () => {
    expect(auditoria({ motivo: 'DEFINICAO', quantidade: 7, anterior: 5, depositoId: 'd1' })).toEqual({
      acao: 'ESTOQUE_MANUAL',
      detalhes: 'Estoque definido manualmente para 7 (depósito: d1)',
      alteracoes: { de: 5, para: 7, depositoId: 'd1' },
    });
    expect(auditoria({ motivo: 'DEFINICAO', quantidade: 7, anterior: null, depositoId: null })).toEqual({
      acao: 'ESTOQUE_MANUAL',
      detalhes: 'Estoque definido manualmente para 7',
      alteracoes: { de: null, para: 7, depositoId: 'all' },
    });
    expect(auditoria({ motivo: 'DEFINICAO', quantidade: 1, anterior: 0, depositoId: 'all' }).detalhes).toBe(
      'Estoque definido manualmente para 1',
    );
  });

  it('ajuste rápido e reposição, com o sinal', () => {
    expect(auditoria({ motivo: 'AJUSTE', quantidade: 1, anterior: 3, depositoId: 'd1' })).toEqual({
      acao: 'AJUSTE_ESTOQUE',
      detalhes: 'Ajuste rápido de estoque (+1)',
      alteracoes: { delta: 1, estoqueAnterior: 3, depositoId: 'd1' },
    });
    expect(auditoria({ motivo: 'AJUSTE', quantidade: -2, anterior: null, depositoId: null }).detalhes).toBe(
      'Ajuste rápido de estoque (-2)',
    );
    expect(auditoria({ motivo: 'REPOSICAO', quantidade: 4, anterior: null, depositoId: null })).toEqual({
      acao: 'REPOSICAO_LOTE',
      detalhes: 'Reposição em lote (+4 un.)',
      alteracoes: { quantidadeAdicionada: 4, estoqueAnterior: null, depositoId: 'all' },
    });
  });

  it('estorno por cancelamento de venda', () => {
    expect(auditoria({ motivo: 'ESTORNO_VENDA', quantidade: 2, vendaId: 'v9' })).toEqual({
      acao: 'ESTORNO_VENDA',
      detalhes: 'Estorno de +2 un. por cancelamento de venda (v9)',
      alteracoes: { vendaId: 'v9', quantidadeEstornada: 2 },
    });
    expect(EVENTOS_DO_ESTOQUE.map((e) => e.tipo)).toEqual(['EstoqueAjustado']);
  });
});
