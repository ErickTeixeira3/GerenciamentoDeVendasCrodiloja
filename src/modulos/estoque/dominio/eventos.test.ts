import { describe, expect, it } from 'vitest';

import { ESTOQUE_AJUSTADO, EVENTOS_DO_ESTOQUE } from './eventos';

describe('EstoqueAjustado (D-69)', () => {
  it('leva a operação, os movimentos e o resumo da auditoria', () => {
    const dados = {
      acao: 'ajustar',
      resumo: 'Ajuste rápido de estoque (+1)',
      lojaId: 'l1',
      movimentos: [{ produtoId: 'p1', varianteId: 'p1', depositoId: 'd1', delta: 1, tipo: 'AJUSTE', motivo: '' }],
    };
    expect(ESTOQUE_AJUSTADO.criar('op1', dados)).toEqual({
      tipo: 'EstoqueAjustado',
      versao: 1,
      agregadoId: 'op1',
      dados,
      resumo: 'Ajuste rápido de estoque (+1)',
    });
    expect(EVENTOS_DO_ESTOQUE.map((e) => e.tipo)).toEqual(['EstoqueAjustado']);
  });
});
