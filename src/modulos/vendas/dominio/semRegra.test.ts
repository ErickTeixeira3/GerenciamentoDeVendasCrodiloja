// O "faturamento sem regra" (F11-T06; VENHIS-05, F7-T06, AF-07): a conta do v1 sobre o retrato gravado, só quando a
// regra baixou o preço.
import { describe, expect, it } from 'vitest';

import { semRegraDaLinha, semRegraDaVenda } from './semRegra';

describe('semRegra', () => {
  it('venda: total + Σ(tabela − praticado) quando alguma linha ficou mais barata; o desconto não entra', () => {
    // Tabela 100,00 + 30,00; a regra cobrou 75,00 + 30,00; o desconto de 8,00 deixou o total em 97,00.
    const linhas = [
      { tabelaCentavos: 10000, praticadoCentavos: 7500 },
      { tabelaCentavos: 3000, praticadoCentavos: 3000 },
    ];
    expect(semRegraDaVenda(9700, linhas)).toBe(12200);
  });

  it('venda sem regra, ou com a regra mais cara que a tabela: o próprio total', () => {
    expect(semRegraDaVenda(5000, [{ tabelaCentavos: 5000, praticadoCentavos: 5000 }])).toBe(5000);
    expect(semRegraDaVenda(5000, [{ tabelaCentavos: 4000, praticadoCentavos: 5000 }])).toBe(5000);
    expect(semRegraDaVenda(0, [])).toBe(0);
  });

  it('venda com uma linha mais barata e outra mais cara: a soma das diferenças, se passar do total', () => {
    const passa = [
      { tabelaCentavos: 5000, praticadoCentavos: 3000 },
      { tabelaCentavos: 2000, praticadoCentavos: 2500 },
    ];
    expect(semRegraDaVenda(5500, passa)).toBe(7000);
    const naoPassa = [
      { tabelaCentavos: 5000, praticadoCentavos: 4500 },
      { tabelaCentavos: 2000, praticadoCentavos: 3000 },
    ];
    expect(semRegraDaVenda(7500, naoPassa)).toBe(7500);
  });

  it('linha: o total dela mais a diferença positiva da regra', () => {
    expect(semRegraDaLinha({ tabelaCentavos: 10000, praticadoCentavos: 7500, totalCentavos: 7000 })).toBe(9500);
    expect(semRegraDaLinha({ tabelaCentavos: 4000, praticadoCentavos: 5000, totalCentavos: 5000 })).toBe(5000);
    expect(semRegraDaLinha({ tabelaCentavos: 0, praticadoCentavos: 0, totalCentavos: 0 })).toBe(0);
  });
});
