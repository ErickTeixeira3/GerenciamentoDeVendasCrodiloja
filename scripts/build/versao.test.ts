// Versão do build (F0-T14).
import { describe, expect, it } from 'vitest';
import { montarVersao, versaoDoBuild } from './versao.mjs';

describe('montarVersao', () => {
  it('junta a versão e o SHA, e marca a cópia modificada', () => {
    expect(montarVersao({ versao: '0.0.0', sha: 'c37a1fd', modificada: false })).toBe('0.0.0+c37a1fd');
    expect(montarVersao({ versao: '0.0.0', sha: 'c37a1fd', modificada: true })).toBe('0.0.0+c37a1fd.mod');
    expect(montarVersao({ versao: '1.2.3', sha: null, modificada: false })).toBe('1.2.3+sem-git');
  });

  it('lê o package.json e o git do repositório', () => {
    expect(versaoDoBuild()).toMatch(/^\d+\.\d+\.\d+\+[0-9a-f]{7}(\.mod)?$/);
  });
});
