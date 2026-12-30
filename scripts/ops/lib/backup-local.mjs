// Leitura de um backup local gerado por `backup-prod` (F0-T03).
//
// Todo arquivo lido é conferido com o SHA-256 do `manifesto.json`. Um backup sem manifesto
// (os de 07/12) ou com um arquivo alterado é recusado.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pastaDosBackups } from './pastas.mjs';

/**
 * O que o backup traz (F15-T02): `completo`, `incremental` ou `empresa` (parcial, só uma empresa). Os dois primeiros
 * têm todos os documentos, mas só o completo leu todos eles do servidor. Um backup de antes da F15 é completo.
 * @param {{ tipo?: string, empresa?: string | null }} resumo o `summary.json`
 * @returns {'completo' | 'incremental' | 'empresa'}
 */
export function tipoDoBackup(resumo) {
  if (resumo.empresa) return 'empresa';
  return resumo.tipo === 'incremental' ? 'incremental' : 'completo';
}

/**
 * O backup mais recente da pasta, pela hora em que terminou. Fica de fora o que não tem todos os documentos: o sem
 * manifesto, o que teve leituras com falha e o de uma empresa só.
 * @param {string} [pastaBase]
 * @returns {string | null}
 */
export function backupMaisRecente(pastaBase = pastaDosBackups()) {
  if (!fs.existsSync(pastaBase)) return null;
  const candidatos = fs
    .readdirSync(pastaBase, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(pastaBase, d.name, 'manifesto.json')))
    .flatMap((d) => {
      const caminho = path.join(pastaBase, d.name);
      const resumo = resumoSemConferir(caminho);
      if (resumo.falhas?.length || tipoDoBackup(resumo) === 'empresa') return [];
      const fim = Date.parse(String(resumo.fim ?? resumo.inicio ?? ''));
      const instante = Number.isNaN(fim) ? fs.statSync(path.join(caminho, 'manifesto.json')).mtimeMs : fim;
      return [{ nome: d.name, caminho, instante }];
    })
    .sort((a, b) => b.instante - a.instante || b.nome.localeCompare(a.nome));
  return candidatos[0]?.caminho ?? null;
}

/** O `summary.json` só para escolher a pasta: quem usa o backup confere o manifesto em `abrirBackup`. */
function resumoSemConferir(/** @type {string} */ pasta) {
  try {
    return JSON.parse(fs.readFileSync(path.join(pasta, 'summary.json'), 'utf8')) ?? {};
  } catch {
    return {};
  }
}

/** Abre um backup e confere a integridade de cada arquivo que for lido. */
export function abrirBackup(pasta) {
  const absoluta = path.resolve(pasta);
  const arquivoDoManifesto = path.join(absoluta, 'manifesto.json');
  if (!fs.existsSync(arquivoDoManifesto)) {
    throw new Error(
      `Backup recusado: não tem manifesto.json, então a integridade não pode ser conferida (${absoluta}).`,
    );
  }
  const bytesDoManifesto = fs.readFileSync(arquivoDoManifesto);
  const manifesto = JSON.parse(bytesDoManifesto.toString('utf8'));

  function lerJson(relativo) {
    const esperado = manifesto[relativo];
    if (!esperado) throw new Error(`Backup recusado: ${relativo} não está no manifesto.`);
    const bytes = fs.readFileSync(path.join(absoluta, relativo));
    const sha = crypto.createHash('sha256').update(bytes).digest('hex');
    if (sha !== esperado.sha256)
      throw new Error(`Backup recusado: ${relativo} não confere com o manifesto. O arquivo foi alterado.`);
    return JSON.parse(bytes.toString('utf8'));
  }

  const resumo = lerJson('summary.json');
  const raizes = Object.keys(manifesto)
    .filter((r) => /^firestore\/collections\/[^/]+\.json$/.test(r))
    .map((r) => r.slice('firestore/collections/'.length, -'.json'.length))
    .sort();
  // Backups anteriores ao R-0017 não consultavam subcoleções: para eles, a lista fica vazia.
  const subcolecoes = manifesto['firestore/subcolecoes.json'] ? lerJson('firestore/subcolecoes.json') : {};

  return {
    pasta: absoluta,
    resumo,
    /** SHA-256 do manifesto: identifica o conteúdo exato do backup. */
    sha256: crypto.createHash('sha256').update(bytesDoManifesto).digest('hex'),
    consultouSubcolecoes: Boolean(manifesto['firestore/subcolecoes.json']),
    /** Um arquivo JSON do backup (por exemplo, `auth/users.json`), conferido com o manifesto. */
    lerJson,
    colecoes: [...raizes, ...Object.keys(subcolecoes).sort()],
    /** Documentos de uma coleção (da raiz ou subcoleção), no formato da API REST. */
    documentos(caminhoDaColecao) {
      if (raizes.includes(caminhoDaColecao)) return lerJson(`firestore/collections/${caminhoDaColecao}.json`);
      if (Object.hasOwn(subcolecoes, caminhoDaColecao)) return subcolecoes[caminhoDaColecao];
      throw new Error(`A coleção ${caminhoDaColecao} não está no backup.`);
    },
  };
}
