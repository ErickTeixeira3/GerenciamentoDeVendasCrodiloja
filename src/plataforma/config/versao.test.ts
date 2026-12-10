// Versão do app (F0-T14): o rótulo da tela.
import { describe, expect, it } from 'vitest';
import { rotuloDaVersao, versaoGravada } from './versao';

describe('rotuloDaVersao', () => {
  it('prefixa com "v" e avisa quando falta', () => {
    expect(rotuloDaVersao('0.0.0+c37a1fd')).toBe('v0.0.0+c37a1fd');
    expect(rotuloDaVersao(undefined)).toBe('versão desconhecida');
    expect(rotuloDaVersao('')).toBe('versão desconhecida');
  });
});

describe('versaoGravada (F3-T07)', () => {
  it('a versão do build, sem o "v"; sem ela, "desconhecida"', () => {
    expect(versaoGravada('0.0.0+c37a1fd.mod')).toBe('0.0.0+c37a1fd.mod');
    expect(versaoGravada(undefined)).toBe('desconhecida');
    expect(versaoGravada('')).toBe('desconhecida');
  });
});
