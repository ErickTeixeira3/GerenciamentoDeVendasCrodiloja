// Os pontos de quebra (F5-T01.b): as `@media` de todo o `src/` só com os valores de `breakpoints.ts`. A regra do
// celular deitado fica em `ui/hooks/hooks.test.tsx`, como consulta de mídia.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { VALORES_DAS_MEDIAS } from './breakpoints';

function arquivos(pasta: string): string[] {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = path.join(pasta, e.name);
    if (e.isDirectory()) return arquivos(caminho);
    return /\.(css|jsx|tsx)$/.test(e.name) ? [caminho] : [];
  });
}

describe('breakpoints', () => {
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
