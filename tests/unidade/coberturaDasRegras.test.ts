// A cobertura mínima das regras (F15-T05.e; AF-72, DoD-06): o `npm run test:rules` exige 100%, e uma rodada com filtro,
// que deixa regras de fora, só mostra o relatório.
import { describe, expect, it } from 'vitest';
import { coberturaMinima } from '../rules/v2/cobertura.global';

const rodada = (...aMais: string[]) => ['node', 'vitest.mjs', 'run', '--config', 'vitest.rules.config.ts', ...aMais];

describe('cobertura mínima das regras', () => {
  it('100% na rodada completa e quando não dá para saber; 0 com filtro; a variável troca o mínimo', () => {
    expect(coberturaMinima(rodada(), undefined)).toBe(100);
    expect(coberturaMinima(['node', 'outro.mjs'], undefined)).toBe(100);
    expect(coberturaMinima(rodada('tests/rules/v2/venda.test.ts'), undefined)).toBe(0);
    expect(coberturaMinima(rodada('-t', 'estoque'), undefined)).toBe(0);
    expect(coberturaMinima(rodada('tests/rules/v2/venda.test.ts'), '90')).toBe(90);
    expect(coberturaMinima(rodada(), '0')).toBe(0);
  });

  it('o comando do package.json é o da rodada completa', async () => {
    const { default: pacote } = await import('../../package.json');
    const comando = pacote.scripts['test:rules'];
    expect(coberturaMinima(comando.split(' '), undefined)).toBe(100);
    expect(comando).toMatch(/ -- vitest run /);
  });
});
