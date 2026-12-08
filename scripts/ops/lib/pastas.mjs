// Pastas de dados fora do repositório e do OneDrive (AGENTS.md regra 4, RSK-11).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ_DO_REPOSITORIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Pasta base dos backups: `CRODILOJA_BACKUPS` ou `~/crodiloja-backups`. */
export function pastaDosBackups() {
  return path.resolve(process.env.CRODILOJA_BACKUPS || path.join(os.homedir(), 'crodiloja-backups'));
}

/** Recusa uma pasta dentro do repositório ou de uma pasta sincronizada pelo OneDrive. */
export function exigirPastaSegura(pasta) {
  const absoluta = path.resolve(pasta);
  const relativa = path.relative(RAIZ_DO_REPOSITORIO, absoluta);
  if (!relativa.startsWith('..') && !path.isAbsolute(relativa)) {
    throw new Error(`Pasta recusada: fica dentro do repositório (${absoluta}).`);
  }
  if (/onedrive/i.test(absoluta)) {
    throw new Error(`Pasta recusada: fica dentro do OneDrive (${absoluta}).`);
  }
  return absoluta;
}

/** Cria uma pasta nova; recusa se ela já existir, para nunca sobrescrever um backup. */
export function criarPastaNova(pasta) {
  if (fs.existsSync(pasta)) throw new Error(`A pasta já existe e não será sobrescrita: ${pasta}`);
  fs.mkdirSync(pasta, { recursive: true });
  return pasta;
}
