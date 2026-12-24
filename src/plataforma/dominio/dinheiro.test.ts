import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ajusteComValor,
  alocarPeloMaiorResto,
  aplicarBp,
  arredondarMeioParaCima,
  bp,
  bpDePercentual,
  centavos,
  centavosDeReais,
  dividirArredondando,
  formatarMoeda,
  formatarPercentual,
  interpretarPercentualPtBr,
  interpretarValorPtBr,
  maximo,
  minimo,
  multiplicar,
  naoNegativo,
  percentualDeBp,
  reaisDeCentavos,
  somar,
  subtrair,
  valorDoAjuste,
} from './dinheiro';
import {
  ajusteDeLegado,
  formatarCentavosV1,
  formatarReaisV1,
  lerCampoDeReaisV1,
  mascararCentavosV1,
  numeroV1,
} from './dinheiroLegado';

const NBSP = ' ';

describe('construtores', () => {
  it('aceitam só inteiros seguros e normalizam −0', () => {
    expect(centavos(150)).toBe(150);
    expect(Object.is(centavos(-0), 0)).toBe(true);
    expect(Object.is(bp(-0), 0)).toBe(true);
    expect(() => centavos(1.5)).toThrow(RangeError);
    expect(() => bp(Number.NaN)).toThrow(RangeError);
    expect(() => centavos(2 ** 53)).toThrow(RangeError);
  });
});

describe('arredondamento', () => {
  it('meio para longe do zero, sem o ruído do float', () => {
    expect(arredondarMeioParaCima(2.5)).toBe(3);
    expect(arredondarMeioParaCima(-2.5)).toBe(-3);
    expect(arredondarMeioParaCima(2.4999)).toBe(2);
    expect(arredondarMeioParaCima(1.005 * 100)).toBe(101);
    expect(Object.is(arredondarMeioParaCima(-0.4), 0)).toBe(true);
    expect(() => arredondarMeioParaCima(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('divisão inteira exata com meio para cima', () => {
    expect(dividirArredondando(125, 10)).toBe(13);
    expect(dividirArredondando(124, 10)).toBe(12);
    expect(dividirArredondando(-125, 10)).toBe(-13);
    expect(dividirArredondando(-4, 10)).toBe(0);
    expect(dividirArredondando(0, 7)).toBe(0);
    expect(() => dividirArredondando(1, 0)).toThrow(RangeError);
    expect(() => dividirArredondando(1.5, 2)).toThrow(RangeError);
  });

  it('propriedade: a divisão difere da exata em no máximo meio', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1e12, max: 1e12 }), fc.integer({ min: 1, max: 1e6 }), (n, d) => {
        expect(Math.abs(dividirArredondando(n, d) - n / d)).toBeLessThanOrEqual(0.5 + 1e-9);
      }),
    );
  });
});

describe('conversões', () => {
  it('reais ↔ centavos e percentual ↔ bp', () => {
    expect(centavosDeReais(12.5)).toBe(1250);
    expect(centavosDeReais(0.1 + 0.2)).toBe(30);
    expect(centavosDeReais(1.005)).toBe(101);
    expect(centavosDeReais(-3.335)).toBe(-334);
    expect(reaisDeCentavos(centavos(1234))).toBe(12.34);
    expect(bpDePercentual(1.25)).toBe(125);
    expect(bpDePercentual(12.345)).toBe(1235);
    expect(percentualDeBp(bp(1250))).toBe(12.5);
  });

  it('propriedade: centavos → reais → centavos é a identidade', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1e11, max: 1e11 }), (c) => {
        expect(centavosDeReais(reaisDeCentavos(centavos(c)))).toBe(c);
      }),
    );
  });
});

describe('operações', () => {
  it('1,25% de R$ 10,00 é R$ 0,13 (12,5 centavos, meio para cima)', () => {
    expect(aplicarBp(centavos(1000), bp(125))).toBe(13);
  });

  it('valor do ajuste: percentual da base ou valor fixo sem teto', () => {
    expect(valorDoAjuste(centavos(2000), { modo: 'percentual', bp: bp(1000) })).toBe(200);
    expect(valorDoAjuste(centavos(100), { modo: 'valor', centavos: centavos(500) })).toBe(500);
  });

  it('o ajuste tem valor só acima de zero, nos dois modos (F13-T05)', () => {
    expect(ajusteComValor({ modo: 'percentual', bp: bp(1) })).toBe(true);
    expect(ajusteComValor({ modo: 'percentual', bp: bp(0) })).toBe(false);
    expect(ajusteComValor({ modo: 'valor', centavos: centavos(1) })).toBe(true);
    expect(ajusteComValor({ modo: 'valor', centavos: centavos(0) })).toBe(false);
  });

  it('soma, subtração, multiplicação, mínimo, máximo e piso zero', () => {
    expect(somar()).toBe(0);
    expect(somar(centavos(1), centavos(2), centavos(3))).toBe(6);
    expect(subtrair(centavos(5), centavos(8))).toBe(-3);
    expect(multiplicar(centavos(250), 3)).toBe(750);
    expect(() => multiplicar(centavos(250), 1.5)).toThrow(RangeError);
    expect(minimo(centavos(2), centavos(1))).toBe(1);
    expect(minimo(centavos(1), centavos(2))).toBe(1);
    expect(maximo(centavos(2), centavos(1))).toBe(2);
    expect(maximo(centavos(1), centavos(2))).toBe(2);
    expect(naoNegativo(centavos(-1))).toBe(0);
    expect(naoNegativo(centavos(7))).toBe(7);
  });
});

describe('interpretarValorPtBr', () => {
  it.each([
    ['1.234,56', 123456],
    ['R$ 1.234,56', 123456],
    [`R$${NBSP}1.234,56`, 123456],
    ['12,5', 1250],
    ['12.50', 1250],
    ['12.5', 1250],
    ['1.234', 123400],
    ['1.234.567', 123456700],
    ['1234', 123400],
    ['0,005', 1],
    [',5', 50],
    ['-3,5', -350],
  ])('"%s" → %i centavos', (texto, esperado) => {
    expect(interpretarValorPtBr(texto)).toBe(esperado);
  });

  it.each(['', 'R$ ', 'abc', '1,2,3', '12.34.5', '-'])('"%s" → null', (texto) => {
    expect(interpretarValorPtBr(texto)).toBeNull();
  });

  it('percentual', () => {
    expect(interpretarPercentualPtBr('12,5')).toBe(1250);
    expect(interpretarPercentualPtBr('10 %')).toBe(1000);
    expect(interpretarPercentualPtBr('.5')).toBe(50);
    expect(interpretarPercentualPtBr('x')).toBeNull();
  });
});

describe('formatação', () => {
  it('moeda em BRL com milhar, pela localidade', () => {
    expect(formatarMoeda(centavos(123456))).toBe(`R$${NBSP}1.234,56`);
    expect(formatarMoeda(centavos(5))).toBe(`R$${NBSP}0,05`);
    expect(formatarMoeda(centavos(-150))).toBe(`-R$${NBSP}1,50`);
    expect(formatarMoeda(centavos(123456), { localidade: 'en-US', moeda: 'USD' })).toBe('$1,234.56');
    expect(formatarMoeda(centavos(100), { localidade: 'en-US', moeda: 'USD' })).toBe('$1.00');
  });

  it('percentual', () => {
    expect(formatarPercentual(bp(1250))).toBe('12,5%');
    expect(formatarPercentual(bp(1000))).toBe('10%');
  });
});

describe('formatos das telas antigas (até a F5)', () => {
  it('"R$ 1234,56" sem milhar', () => {
    expect(formatarReaisV1(1234.5)).toBe('R$ 1234,50');
    expect(formatarCentavosV1(centavos(123450))).toBe('R$ 1234,50');
    expect(formatarCentavosV1(centavos(-29))).toBe('R$ -0,29');
  });

  it('máscara dos dígitos ÷ 100', () => {
    expect(mascararCentavosV1('1a2b3')).toBe('R$ 1,23');
    expect(mascararCentavosV1('R$ 1.234,56')).toBe('R$ 1234,56');
    expect(mascararCentavosV1('abc')).toBe('');
  });

  it('leitura do campo como hoje: pontos somem, vazio e inválido viram 0', () => {
    expect(lerCampoDeReaisV1('R$ 1.234,56')).toBe(123456);
    expect(lerCampoDeReaisV1('12.5')).toBe(12500);
    expect(lerCampoDeReaisV1('')).toBe(0);
    expect(lerCampoDeReaisV1('abc')).toBe(0);
  });

  it('propriedade: no texto da máscara, a leitura antiga e a nova dão o mesmo', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1e9 }), (c) => {
        const texto = mascararCentavosV1(String(c));
        expect(lerCampoDeReaisV1(texto)).toBe(c);
        expect(interpretarValorPtBr(texto)).toBe(c);
      }),
    );
  });
});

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

describe('alocarPeloMaiorResto', () => {
  it('distribui inteiros sem exceder nenhuma parte e trata zeros/empates', () => {
    expect(alocarPeloMaiorResto(10, [33, 33, 34])).toEqual([3, 3, 4]);
    expect(alocarPeloMaiorResto(10, [10, 10])).toEqual([5, 5]);
    expect(alocarPeloMaiorResto(1, [0, 1, 1])).toEqual([0, 1, 0]);
    expect(alocarPeloMaiorResto(0, [100, 200])).toEqual([0, 0]);
    expect(alocarPeloMaiorResto(-5, [100, 200])).toEqual([0, 0]);
    expect(alocarPeloMaiorResto(10, [0, 0])).toEqual([0, 0]);
    expect(alocarPeloMaiorResto(500, [100, 200])).toEqual([100, 200]);
    expect(alocarPeloMaiorResto(2, [1, 1])).toEqual([1, 1]);
  });

  it('propriedade: soma exata e teto individual respeitado', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100_000 }),
        fc.array(fc.integer({ min: 0, max: 50_000 }), { minLength: 1, maxLength: 10 }),
        (total, partes) => {
          const resultado = alocarPeloMaiorResto(total, partes);
          const somaPartes = partes.reduce((a, b) => a + b, 0);
          const somaAlocada = resultado.reduce((a, b) => a + b, 0);
          expect(somaAlocada).toBe(Math.min(total, somaPartes));
          resultado.forEach((v, i) => {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(partes[i] ?? 0);
          });
        },
      ),
    );
  });
});
