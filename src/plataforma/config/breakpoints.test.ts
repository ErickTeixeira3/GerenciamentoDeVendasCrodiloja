// Os pontos de quebra (F5-T01.b): a regra do celular deitado e as `@media` de todo o `src/` só com os valores de
// `breakpoints.ts`.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { ehCelularDeitado, VALORES_DAS_MEDIAS } from './breakpoints';

function arquivos(pasta: string): string[] {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(pasta, e.name);
    if (e.isDirectory()) return arquivos(caminho);
    return /\.(css|jsx|tsx)$/.test(e.name) ? [caminho] : [];
  });
}

describe('breakpoints', () => {
  it('celular deitado: paisagem, até 550 de altura e até 1050 de largura', () => {
    expect(ehCelularDeitado({ largura: 844, altura: 390 })).toBe(true);
    expect(ehCelularDeitado({ largura: 1050, altura: 550 })).toBe(true);
    expect(ehCelularDeitado({ largura: 1051, altura: 500 })).toBe(false);
    expect(ehCelularDeitado({ largura: 900, altura: 551 })).toBe(false);
    expect(ehCelularDeitado({ largura: 390, altura: 844 })).toBe(false);
    expect(ehCelularDeitado({ largura: 1334, altura: 800 })).toBe(false);
  });

  it('nenhuma @media usa um valor fora de breakpoints.ts', () => {
    const fora: string[] = [];
    for (const arquivo of arquivos(path.resolve(__dirname, '..', '..'))) {
      for (const media of fs.readFileSync(arquivo, 'utf8').match(/@media[^{]*/g) ?? []) {
        for (const [, numero] of media.matchAll(/(\d+)px/g)) {
          if (!VALORES_DAS_MEDIAS.includes(Number(numero))) fora.push(`${arquivo}: ${media.trim()}`);
        }
      }
    }
    expect(fora).toEqual([]);
  });
});
