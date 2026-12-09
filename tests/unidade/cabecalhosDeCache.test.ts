// Cabeçalhos de cache do Hosting (F1-T09, R-0038): o index.html e as rotas do app são revalidados a cada abertura,
// e os arquivos de /assets/, que têm hash no nome, ficam em cache por um ano. Assim um tablet pega a versão nova
// ao recarregar. A ordem importa: quando duas regras casam, vale a última (conferido na homologação, R-0038).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Regra = { source: string; headers: { key: string; value: string }[] };
const config = JSON.parse(readFileSync(new URL('../../firebase.json', import.meta.url), 'utf8')) as {
  hosting: { headers?: Regra[]; rewrites?: { source: string; destination: string }[] };
};
const regras = config.hosting.headers ?? [];
const cacheDe = (source: string) =>
  regras.find((r) => r.source === source)?.headers.find((h) => h.key === 'Cache-Control')?.value;

describe('cabeçalhos de cache do Hosting', () => {
  it('tudo, inclusive o index.html servido pela reescrita, é revalidado a cada abertura', () => {
    expect(cacheDe('**')).toBe('no-cache');
    expect(config.hosting.rewrites).toContainEqual({ source: '**', destination: '/index.html' });
  });

  it('os arquivos de /assets/ (com hash no nome) ficam em cache por um ano, sem revalidar', () => {
    expect(cacheDe('/assets/**')).toBe('public, max-age=31536000, immutable');
  });

  it('a regra de /assets/ vem depois da geral, para prevalecer', () => {
    expect(regras.map((r) => r.source)).toEqual(['**', '/assets/**']);
  });
});
