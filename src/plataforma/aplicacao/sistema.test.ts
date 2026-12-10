import { describe, expect, it } from 'vitest';

import { compararVersoes, decidirVersao } from './sistema';

describe('versão mínima (F4-T03.d)', () => {
  it('compara maior, menor e correção, ignorando o commit do build', () => {
    expect(compararVersoes('1.2.3+abc1234', '1.2.3')).toBe(0);
    expect(compararVersoes('1.2.3', '1.10.0')).toBeLessThan(0);
    expect(compararVersoes('2.0.0', '1.9.9')).toBeGreaterThan(0);
    expect(compararVersoes('v1.0.1', '1.0.0')).toBeGreaterThan(0);
    expect(compararVersoes('1.0.0-beta', '1.0.0')).toBe(0);
    expect(compararVersoes('desconhecida', '1.0.0')).toBeNull();
    expect(compararVersoes('1.0.0', '1.0')).toBeNull();
  });

  it('bloqueia só com rede e versão menor que a mínima', () => {
    const minima = { versaoMinimaApp: '1.2.0' };
    expect(decidirVersao('1.1.9+abc', minima, true)).toBe('atualizar');
    expect(decidirVersao('1.2.0+abc', minima, true)).toBe('liberado');
    expect(decidirVersao('1.3.0+abc', minima, true)).toBe('liberado');
    expect(decidirVersao('1.1.9+abc', minima, false)).toBe('liberado');
    expect(decidirVersao('1.1.9+abc', null, true)).toBe('liberado');
    expect(decidirVersao('1.1.9+abc', { versaoMinimaApp: null }, true)).toBe('liberado');
    expect(decidirVersao('desconhecida', minima, true)).toBe('liberado');
  });
});
