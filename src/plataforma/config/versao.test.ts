// Versão do app (F0-T14): o rótulo da tela.
import { describe, expect, it } from 'vitest';
import { rotuloDaVersao } from './versao';

describe('rotuloDaVersao', () => {
  it('prefixa com "v" e avisa quando falta', () => {
    expect(rotuloDaVersao('0.0.0+c37a1fd')).toBe('v0.0.0+c37a1fd');
    expect(rotuloDaVersao(undefined)).toBe('versão desconhecida');
    expect(rotuloDaVersao('')).toBe('versão desconhecida');
  });
});
