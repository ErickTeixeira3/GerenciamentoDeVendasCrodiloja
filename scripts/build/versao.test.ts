// Versão do build (F0-T14).
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { montarVersao, versaoDoBuild } from './versao.mjs';

const lerJson = (arquivo: string) => JSON.parse(fs.readFileSync(arquivo, 'utf8')) as Record<string, unknown>;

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

// F11-T09 (AF-13, D-86): o package.json leva a versão de cada release (R9 = 2.0.1), e não mais o 0.0.0. É ela que o
// app mostra, grava como `appVersao` nas vendas e na auditoria e compara com o `Sistema/app.versaoMinimaApp`.
describe('versão da release (F11-T09, D-86)', () => {
  const pacote = lerJson('package.json');
  const travado = lerJson('package-lock.json');

  it('o package.json tem uma versão de release, e o package-lock.json a mesma', () => {
    expect(pacote['version']).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pacote['version']).not.toBe('0.0.0');
    const raiz = (travado['packages'] as Record<string, { version?: string }>)[''];
    expect({ lock: travado['version'], raiz: raiz?.version }).toEqual({
      lock: pacote['version'],
      raiz: pacote['version'],
    });
  });

  it('o build começa pela versão da release, seguida do commit', () => {
    expect(versaoDoBuild().startsWith(`${String(pacote['version'])}+`)).toBe(true);
  });
});
