import { describe, expect, it } from 'vitest';
import {
  decimalDaQuantidade,
  formatarQuantidade,
  quantidade,
  quantidadeDoDecimal,
  somarQuantidades,
  UNIDADE_PADRAO,
} from './quantidade';

const kg = { unidade: 'kg', casasDecimais: 3 };

describe('Quantidade (D-33; E-12 preparada)', () => {
  it('só inteiros, na menor unidade; −0 vira 0', () => {
    expect(quantidade(3)).toBe(3);
    expect(Object.is(quantidade(-0), 0)).toBe(true);
    expect(() => quantidade(1.5)).toThrow(RangeError);
  });

  it('unidade padrão: unidades inteiras, como a Crodiloja', () => {
    expect(UNIDADE_PADRAO).toEqual({ unidade: 'un', casasDecimais: 0 });
    expect(quantidadeDoDecimal(2)).toBe(2);
    expect(formatarQuantidade(quantidade(3))).toBe('3 un');
  });

  it('pesável: guarda gramas e mostra kg (meio para cima)', () => {
    expect(quantidadeDoDecimal(1.25, kg)).toBe(1250);
    expect(quantidadeDoDecimal(0.0005, kg)).toBe(1);
    expect(decimalDaQuantidade(quantidade(1250), kg)).toBe(1.25);
    expect(decimalDaQuantidade(quantidade(4))).toBe(4);
    expect(formatarQuantidade(quantidade(1250), kg)).toBe('1,250 kg');
    expect(somarQuantidades(quantidade(1250), quantidade(750))).toBe(2000);
    expect(somarQuantidades()).toBe(0);
  });
});
