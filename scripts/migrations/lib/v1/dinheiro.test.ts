// Os valores de dinheiro gravados na v1 (F2-T01; F13-T07: os casos vieram de `src/plataforma/dominio/dinheiro.test.ts`).
import { describe, expect, it } from 'vitest';
import { ajusteDeLegado, numeroV1 } from './dinheiro';

describe('valores gravados de hoje', () => {
  it('numeroV1 é o Number(x) || 0', () => {
    expect(numeroV1('12.5')).toBe(12.5);
    expect(numeroV1('abc')).toBe(0);
    expect(numeroV1(undefined)).toBe(0);
  });

  it('ajusteDeLegado: pct é percentual; o resto é valor em reais', () => {
    expect(ajusteDeLegado('pct', 12.5)).toEqual({ modo: 'percentual', bp: 1250 });
    expect(ajusteDeLegado('val', '2.5')).toEqual({ modo: 'valor', centavos: 250 });
    expect(ajusteDeLegado(undefined, null)).toEqual({ modo: 'valor', centavos: 0 });
  });
});
