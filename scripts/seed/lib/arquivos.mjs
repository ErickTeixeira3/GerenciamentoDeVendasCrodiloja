// Arquivos da semente (F0-T06): gravação com manifesto e leitura com conferência do SHA-256.
//
// A semente fica em `CRODILOJA_DADOS` ou `~/crodiloja-dados`, sempre fora do repositório e do OneDrive
// (AGENTS.md regra 4, RSK-11), numa pasta que nunca é sobrescrita:
//   seed/<nome>/firestore.json   documentos ({ caminho, fields }, no formato da API REST)
//   seed/<nome>/auth.json        contas ({ uid, email, desabilitada }), sem senha
//   seed/<nome>/manifesto.json   tipo, backup de origem, contagens e SHA-256 dos dois arquivos
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarPastaNova, exigirPastaSegura } from '../../ops/lib/pastas.mjs';

const ARQUIVOS = ['firestore.json', 'auth.json'];
const sha256 = (/** @type {Buffer | string} */ bytes) => crypto.createHash('sha256').update(bytes).digest('hex');

/** Pasta base dos dados locais: `CRODILOJA_DADOS` ou `~/crodiloja-dados`. */
export function pastaDosDados(env = process.env) {
  return exigirPastaSegura(env.CRODILOJA_DADOS || path.join(os.homedir(), 'crodiloja-dados'));
}

/** Semente padrão: `CRODILOJA_SEMENTE` ou a semente de teste congelada (`seed/teste`). */
export function sementePadrao(env = process.env) {
  return exigirPastaSegura(env.CRODILOJA_SEMENTE || path.join(pastaDosDados(env), 'seed', 'teste'));
}

/**
 * Grava a semente numa pasta nova.
 * @param {string} pasta
 * @param {{ contas: unknown[], documentos: unknown[], contagens: Record<string, number> }} semente
 * @param {Record<string, unknown>} metadados tipo, origem e data
 */
export function gravarSemente(pasta, semente, metadados) {
  criarPastaNova(exigirPastaSegura(pasta));
  /** @type {Record<string, string>} */
  const somas = {};
  const conteudos = { 'firestore.json': semente.documentos, 'auth.json': semente.contas };
  for (const nome of ARQUIVOS) {
    const texto = `${JSON.stringify(conteudos[/** @type {'auth.json'} */ (nome)], null, 1)}\n`;
    fs.writeFileSync(path.join(pasta, nome), texto);
    somas[nome] = sha256(texto);
  }
  const manifesto = {
    ...metadados,
    contagens: semente.contagens,
    documentos: semente.documentos.length,
    contas: semente.contas.length,
    sha256: somas,
  };
  fs.writeFileSync(path.join(pasta, 'manifesto.json'), `${JSON.stringify(manifesto, null, 2)}\n`);
  return manifesto;
}

/** Lê a semente e recusa arquivo ausente ou alterado. */
export function abrirSemente(/** @type {string} */ pasta) {
  const manifestoArq = path.join(pasta, 'manifesto.json');
  if (!fs.existsSync(manifestoArq)) throw new Error(`Semente não encontrada (sem manifesto.json): ${pasta}`);
  const manifesto = JSON.parse(fs.readFileSync(manifestoArq, 'utf8'));
  /** @type {Record<string, any>} */
  const lidos = {};
  for (const nome of ARQUIVOS) {
    const bytes = fs.readFileSync(path.join(pasta, nome));
    if (sha256(bytes) !== manifesto.sha256?.[nome])
      throw new Error(`Semente recusada: ${nome} não confere com o manifesto.`);
    lidos[nome] = JSON.parse(bytes.toString('utf8'));
  }
  return {
    manifesto,
    /** @type {import('./semente.mjs').DocumentoDaSemente[]} */
    documentos: lidos['firestore.json'],
    /** @type {import('./semente.mjs').ContaDaSemente[]} */
    contas: lidos['auth.json'],
  };
}
