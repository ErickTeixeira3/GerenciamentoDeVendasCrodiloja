import { describe, expect, it } from 'vitest';

import { emailValido, normalizarEmail, validarSenha } from './senha';

describe('equipe/dominio/senha (F8-T07, F8-T11)', () => {
  it('normaliza e valida e-mail', () => {
    expect(normalizarEmail('  Maria@Teste.Local  ')).toBe('maria@teste.local');
    expect(emailValido('maria@teste.local')).toBe(true);
    expect(emailValido('invalido')).toBe(false);
    expect(emailValido(`${'a'.repeat(315)}@b.com`)).toBe(false);
  });

  it('valida força mínima da senha (8 caracteres, letra e número)', () => {
    expect(validarSenha('Abc1234')).toEqual({ valida: false, motivo: 'curta' });
    expect(validarSenha('12345678')).toEqual({ valida: false, motivo: 'semLetra' });
    expect(validarSenha('abcdefgh')).toEqual({ valida: false, motivo: 'semNumero' });
    expect(validarSenha('Senha123')).toEqual({ valida: true });
  });
});
