// Versão do app no build (F0-T14): `<versão do package.json>+<SHA curto do commit>`, com `.mod` quando a
// cópia de trabalho tem mudanças não commitadas. O vite.config.js a entrega ao app em VITE_APP_VERSION.
// Com ela, um bug relatado leva ao commit e à entrada do REGISTRO (AGENTS.md §7).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Monta o texto da versão. Funções puras, para o teste.
 * @param {{ versao: string, sha: string | null, modificada: boolean }} partes
 */
export function montarVersao({ versao, sha, modificada }) {
  if (!sha) return `${versao}+sem-git`;
  return `${versao}+${sha}${modificada ? '.mod' : ''}`;
}

/** Versão do build a partir do package.json e do git da pasta indicada. */
export function versaoDoBuild(raiz = process.cwd()) {
  const { version } = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
  const git = (/** @type {string[]} */ args) =>
    execFileSync('git', args, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    return montarVersao({
      versao: version,
      sha: git(['rev-parse', '--short=7', 'HEAD']),
      modificada: git(['status', '--porcelain']) !== '',
    });
  } catch {
    return montarVersao({ versao: version, sha: null, modificada: false });
  }
}
