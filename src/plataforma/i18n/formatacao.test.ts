import { describe, expect, it } from 'vitest';

import { bp, centavos } from '../dominio/dinheiro';
import { criarFormatacao, formatacao } from './formatacao';

// O `Intl` separa o símbolo da moeda com um espaço fixo (U+00A0).
const ESPACO = String.fromCharCode(0xa0);

describe('formatação pela localidade (F4-T07.b)', () => {
  it('pt-BR e BRL: moeda, número e percentual', () => {
    expect(formatacao.moeda(centavos(123450))).toBe(`R$${ESPACO}1.234,50`);
    expect(formatacao.moeda(centavos(5))).toBe(`R$${ESPACO}0,05`);
    expect(formatacao.numero(1234.5)).toBe('1.234,5');
    expect(formatacao.numero(2, 2)).toBe('2,00');
    expect(formatacao.percentual(bp(1250))).toBe('12,5%');
  });

  it('data e hora no fuso de São Paulo (00:30 UTC ainda é o dia anterior lá)', () => {
    const madrugadaUtc = Date.UTC(2026, 11, 10, 0, 30);
    expect(formatacao.data(madrugadaUtc)).toBe('09/12/2026');
    expect(formatacao.dataHora(new Date(madrugadaUtc))).toBe('09/12/2026, 21:30');
  });

  it('outra localidade muda a moeda, os separadores e o fuso', () => {
    const f = criarFormatacao({ idioma: 'en-US', moeda: 'USD', fuso: 'UTC' });
    expect(f.moeda(centavos(123450))).toBe('$1,234.50');
    expect(f.data(Date.UTC(2026, 11, 10, 0, 30))).toBe('12/10/2026');
  });
});
