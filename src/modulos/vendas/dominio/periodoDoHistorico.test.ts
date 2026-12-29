// O período do histórico e o do lucro (F14-T04.c; D-91, D-105).
import { describe, expect, it } from 'vitest';

import { DIAS_DO_PERIODO_PADRAO, DIAS_MAXIMOS_DO_LUCRO, diasDoPeriodo, periodoCabeNoLucro } from './periodoDoHistorico';

describe('período do histórico e do lucro', () => {
  it('o histórico abre nos últimos 31 dias, e o lucro vai até 92', () => {
    expect(DIAS_DO_PERIODO_PADRAO).toBe(31);
    expect(DIAS_MAXIMOS_DO_LUCRO).toBe(92);
  });

  it('dias entre o início e o fim, inclusive na virada do mês e do ano', () => {
    expect(diasDoPeriodo('2026-12-29', '2026-12-29')).toBe(0);
    expect(diasDoPeriodo('2026-11-28', '2026-12-29')).toBe(31);
    expect(diasDoPeriodo('2026-12-20', '2027-01-10')).toBe(21);
    expect(diasDoPeriodo('2026-12-29', '2026-12-28')).toBe(-1);
  });

  it('sem início, sem fim ou com data inválida, não há período', () => {
    expect(diasDoPeriodo('', '2026-12-29')).toBeNull();
    expect(diasDoPeriodo('2026-12-29', '')).toBeNull();
    expect(diasDoPeriodo('29/12/2026', '2026-12-29')).toBeNull();
  });

  it('o lucro cabe num período em ordem de até 92 dias', () => {
    expect(periodoCabeNoLucro('2026-09-28', '2026-12-29')).toBe(true);
    expect(periodoCabeNoLucro('2026-09-27', '2026-12-29')).toBe(false);
    expect(periodoCabeNoLucro('2026-12-29', '2026-12-29')).toBe(true);
    expect(periodoCabeNoLucro('2026-12-29', '2026-12-28')).toBe(false);
    expect(periodoCabeNoLucro('', '2026-12-29')).toBe(false);
  });
});
