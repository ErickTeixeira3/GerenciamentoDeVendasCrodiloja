import { describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import { calcularCustoTotal, calcularLucro, custoVigenteEm } from './lucro';

describe('cálculo puro de custo e lucro (D-29, D-30)', () => {
  it('calcularCustoTotal e calcularLucro subtraem custo, taxa e comissão do total', () => {
    const custo = calcularCustoTotal([
      { quantidade: 2, custoUnitarioCentavos: centavos(1200) },
      { quantidade: 1, custoUnitarioCentavos: centavos(600) },
    ]);
    expect(custo).toBe(3000);
    expect(
      calcularLucro({
        totalCentavos: centavos(8000),
        custoCentavos: custo,
        taxaCentavos: centavos(200),
        comissaoCentavos: centavos(800),
      }),
    ).toBe(4000);
  });

  it('custoVigenteEm ordena o histórico e escolhe a entrada vigente na data da venda', () => {
    const historico = [
      { desde: new Date('2026-12-10T10:00:00Z'), custoCentavos: centavos(1500) },
      { desde: new Date('2026-12-01T10:00:00Z'), custoCentavos: centavos(1000) },
      { desde: new Date('2026-12-05T10:00:00Z'), custoCentavos: centavos(1200) },
    ];
    expect(custoVigenteEm([], centavos(900), new Date('2026-12-06T00:00:00Z'))).toBe(900);
    expect(custoVigenteEm(historico, centavos(1500), new Date('2026-11-30T00:00:00Z'))).toBe(1000);
    expect(custoVigenteEm(historico, centavos(1500), new Date('2026-12-05T10:00:00Z'))).toBe(1200);
    expect(custoVigenteEm(historico, centavos(1500), Date.parse('2026-12-12T00:00:00Z'))).toBe(1500);
  });
});
