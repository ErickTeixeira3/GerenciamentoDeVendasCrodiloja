import { describe, expect, it } from 'vitest';

import { desvioDeRelogioMs, LIMITE_DESVIO_RELOGIO_MS, relogioDesajustado } from './datas';

describe('desvio de relógio (F9-T05)', () => {
  it('calcula a diferença absoluta entre o relógio local e o servidor', () => {
    const servidor = new Date('2026-12-17T12:00:00Z');
    expect(desvioDeRelogioMs(new Date('2026-12-17T12:02:00Z'), servidor)).toBe(120_000);
    expect(desvioDeRelogioMs(new Date('2026-12-17T11:57:00Z'), servidor)).toBe(180_000);
  });

  it('detecta relógio desajustado apenas quando servidor foi obtido e excede 5 minutos', () => {
    const servidor = new Date('2026-12-17T12:00:00Z');
    expect(LIMITE_DESVIO_RELOGIO_MS).toBe(300_000);
    expect(relogioDesajustado(new Date('2026-12-17T12:00:00Z'), null)).toBe(false);
    expect(relogioDesajustado(new Date('2026-12-17T12:05:00Z'), servidor)).toBe(false);
    expect(relogioDesajustado(new Date('2026-12-17T12:05:01Z'), servidor)).toBe(true);
    expect(relogioDesajustado(new Date('2026-12-17T11:54:59Z'), servidor)).toBe(true);
  });
});
