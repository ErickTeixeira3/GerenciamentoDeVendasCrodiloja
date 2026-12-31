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

/**
 * A pasta pedida ou, se ela já existir, a primeira livre com `-2`, `-3`… no fim (F15-T05.f, AF-73): repetir um deploy no
 * mesmo dia faz outro backup, sem tocar no anterior.
 */
export function pastaLivre(pasta) {
  let livre = pasta;
  for (let n = 2; fs.existsSync(livre); n++) livre = `${pasta}-${n}`;
  return livre;
}

/** Cria uma pasta nova; recusa se ela já existir, para nunca sobrescrever um backup. */
export function criarPastaNova(pasta) {
  if (fs.existsSync(pasta)) throw new Error(`A pasta já existe e não será sobrescrita: ${pasta}`);
  fs.mkdirSync(pasta, { recursive: true });
  return pasta;
}
