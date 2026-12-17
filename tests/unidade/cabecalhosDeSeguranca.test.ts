// Cabeçalhos de segurança no Hosting (F8-T05; DoD-09): CSP com frame-ancestors 'none' e sem script inline,
// X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy e HSTS.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Regra = { source: string; headers: { key: string; value: string }[] };
const config = JSON.parse(readFileSync(new URL('../../firebase.json', import.meta.url), 'utf8')) as {
  hosting: { headers?: Regra[] };
};
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

const regraGeral = (config.hosting.headers ?? []).find((r) => r.source === '**');
const cabecalho = (chave: string) => regraGeral?.headers.find((h) => h.key === chave)?.value;

describe('cabeçalhos de segurança do Hosting (F8-T05)', () => {
  it('envia CSP restrita com frame-ancestors none e sem unsafe-inline em script-src', () => {
    const csp = cabecalho('Content-Security-Policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("worker-src 'self'");
    expect(csp).toContain("manifest-src 'self'");
    expect(csp).not.toContain('fonts.googleapis.com');
    expect(csp).not.toContain('fonts.gstatic.com');
    const scriptSrc = csp
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith('script-src'));
    expect(scriptSrc).toBeDefined();
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
  });

  it('envia nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy e HSTS', () => {
    expect(cabecalho('X-Content-Type-Options')).toBe('nosniff');
    expect(cabecalho('X-Frame-Options')).toBe('DENY');
    expect(cabecalho('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(cabecalho('Permissions-Policy')).toContain('camera=()');
    expect(cabecalho('Permissions-Policy')).toContain('microphone=()');
    expect(cabecalho('Strict-Transport-Security')).toContain('max-age=31536000');
  });

  it('index.html não contém scripts inline nem Google Fonts (compatível com CSP estrita e PWA local)', () => {
    expect(indexHtml).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i);
    expect(indexHtml).toContain('src="/tema-inicial.js"');
    expect(indexHtml).not.toContain('fonts.googleapis.com');
    expect(indexHtml).not.toContain('fonts.gstatic.com');
    expect(indexHtml).toContain('href="/manifest.webmanifest"');
  });
});
