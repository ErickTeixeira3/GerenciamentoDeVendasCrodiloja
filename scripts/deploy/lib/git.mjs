// Estado do git da pasta do repositório, para o deploy (F0-T11).
import { execFileSync } from 'node:child_process';

/** @param {string} raiz */
export function estadoDoGit(raiz) {
  const git = (/** @type {string[]} */ args) =>
    execFileSync('git', args, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  return { commit: git(['rev-parse', 'HEAD']), sujo: git(['status', '--porcelain']) !== '' };
}
