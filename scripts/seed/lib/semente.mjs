// Semente anonimizada (F0-T06): funções puras que transformam um backup da produção na semente do
// emulador e da homologação.
//
// - Os ids dos documentos e os UIDs das contas são mantidos (as regras de contenção usam os UIDs).
// - Todo e-mail, em qualquer campo, chave ou texto, vira `usuarioN@teste.local`. A numeração segue a
//   ordem de criação das contas, então a mesma conta tem sempre o mesmo apelido. Um e-mail que não é de
//   nenhuma conta ganha o próximo número.
// - Nada é descartado: os dados de teste da produção continuam como estão (D-35).
import { caminhoRelativo } from '../../ops/lib/documentos.mjs';

export const DOMINIO_DE_TESTE = 'teste.local';
const EMAIL = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}/g;

/**
 * @typedef {{ uid: string, email?: string, disabled?: boolean, createdAt?: string }} ContaDoBackup
 * @typedef {{ uid: string, email: string, desabilitada: boolean }} ContaDaSemente
 * @typedef {{ caminho: string, fields: Record<string, unknown> }} DocumentoDaSemente
 */

/** Troca e-mails reais por apelidos estáveis. */
export function criarAnonimizador(/** @type {ContaDoBackup[]} */ contas) {
  /** @type {Map<string, string>} */
  const apelidos = new Map();
  const apelido = (/** @type {string} */ email) => {
    const chave = email.toLowerCase();
    if (chave.endsWith(`@${DOMINIO_DE_TESTE}`)) return chave;
    if (!apelidos.has(chave)) apelidos.set(chave, `usuario${apelidos.size + 1}@${DOMINIO_DE_TESTE}`);
    return /** @type {string} */ (apelidos.get(chave));
  };
  const ordenadas = [...contas].sort(
    (a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')) || a.uid.localeCompare(b.uid),
  );
  for (const conta of ordenadas) if (conta.email) apelido(conta.email);

  const texto = (/** @type {string} */ s) => s.replace(EMAIL, apelido);
  /** @returns {any} */
  const valor = (/** @type {any} */ v) => {
    if (typeof v === 'string') return texto(v);
    if (Array.isArray(v)) return v.map(valor);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [texto(k), valor(x)]));
    }
    return v;
  };
  return { apelido, texto, valor, quantidade: () => apelidos.size };
}

/** E-mails que não são de teste, em qualquer texto ou chave. Usado para provar a anonimização. */
export function emailsReais(/** @type {unknown} */ v) {
  /** @type {Set<string>} */
  const achados = new Set();
  const olhar = (/** @type {string} */ s) => {
    for (const e of s.match(EMAIL) ?? []) if (!e.toLowerCase().endsWith(`@${DOMINIO_DE_TESTE}`)) achados.add(e);
  };
  const andar = (/** @type {any} */ x) => {
    if (typeof x === 'string') olhar(x);
    else if (Array.isArray(x)) x.forEach(andar);
    else if (x && typeof x === 'object') {
      for (const [k, y] of Object.entries(x)) {
        olhar(k);
        andar(y);
      }
    }
  };
  andar(v);
  return [...achados];
}

/**
 * Monta a semente a partir das contas e dos documentos de um backup.
 * @param {{ contas: ContaDoBackup[], colecoes: Record<string, { name: string, fields?: Record<string, unknown> }[]> }} entrada
 * @returns {{ contas: ContaDaSemente[], documentos: DocumentoDaSemente[], contagens: Record<string, number> }}
 */
export function montarSemente({ contas, colecoes }) {
  const anonimizador = criarAnonimizador(contas);
  const contasDaSemente = contas
    .map((c) => ({
      uid: c.uid,
      email: c.email ? anonimizador.apelido(c.email) : `${c.uid}@${DOMINIO_DE_TESTE}`,
      desabilitada: Boolean(c.disabled),
    }))
    .sort((a, b) => a.email.localeCompare(b.email));
  /** @type {DocumentoDaSemente[]} */
  const documentos = [];
  /** @type {Record<string, number>} */
  const contagens = {};
  for (const colecao of Object.keys(colecoes).sort()) {
    const docs = colecoes[colecao] ?? [];
    contagens[colecao] = docs.length;
    for (const doc of docs) {
      const caminho = anonimizador.texto(caminhoRelativo(doc.name));
      documentos.push({ caminho, fields: anonimizador.valor(doc.fields ?? {}) });
    }
  }
  const restantes = emailsReais({ contasDaSemente, documentos });
  if (restantes.length) throw new Error(`A anonimização deixou ${restantes.length} e-mail(s) real(is) na semente.`);
  return { contas: contasDaSemente, documentos, contagens };
}

/**
 * Troca o projeto das referências (`referenceValue`) pelo projeto de destino. A produção grava
 * referências a `projects/crodiloja-599eb/…`, que outro projeto do Firestore recusa.
 * @returns {any}
 */
export function referenciasNoProjeto(/** @type {any} */ v, /** @type {string} */ projeto) {
  if (Array.isArray(v)) return v.map((x) => referenciasNoProjeto(x, projeto));
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [
        k,
        k === 'referenceValue' && typeof x === 'string'
          ? x.replace(/^projects\/[^/]+\//, `projects/${projeto}/`)
          : referenciasNoProjeto(x, projeto),
      ]),
    );
  }
  return v;
}
