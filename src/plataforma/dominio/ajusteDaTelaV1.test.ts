import { describe, expect, it } from 'vitest';

import type { Ajuste } from './dinheiro';
import { ajusteParaTelaV1 } from './ajusteDaTelaV1';

describe('ajusteParaTelaV1', () => {
  it('percentual em % e valor em reais, como as telas de hoje editam', () => {
    expect(ajusteParaTelaV1({ modo: 'percentual', bp: 1250 } as Ajuste)).toEqual({ tipo: 'pct', valor: 12.5 });
    expect(ajusteParaTelaV1({ modo: 'valor', centavos: 1990 } as Ajuste)).toEqual({ tipo: 'val', valor: 19.9 });
  });
});
