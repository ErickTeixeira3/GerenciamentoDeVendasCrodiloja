// Acesso SOMENTE LEITURA às APIs do Firebase (F0-T03).
//
// - A credencial é a conta do firebase-tools vinculada à pasta do projeto. O token de acesso
//   existe só em memória: nunca é impresso, gravado ou incluído em mensagens de erro.
// - Toda chamada passa por uma lista fechada de operações de leitura (GET e endpoints de
//   listagem ou consulta). Qualquer outra é recusada antes de sair da máquina.
import { createRequire } from 'node:module';
import path from 'node:path';

export const PROJETO_PRODUCAO = 'crodiloja-599eb';

const FIRESTORE = String.raw`https://firestore\.googleapis\.com/v1/projects/[a-z0-9-]+/databases/\(default\)`;

/** Operações de leitura permitidas: [método, padrão da URL]. */
const OPERACOES_PERMITIDAS = [
  ['GET', new RegExp(`^${FIRESTORE}$`)],
  ['GET', new RegExp(`^${FIRESTORE}/collectionGroups/-/indexes(\\?[^#]*)?$`)],
  ['GET', new RegExp(`^${FIRESTORE}/documents/[^?#:]+(\\?[^#]*)?$`)],
  ['POST', new RegExp(`^${FIRESTORE}/documents(/[^?#:]+)?:(listCollectionIds|runQuery|runAggregationQuery)$`)],
  ['GET', /^https:\/\/firebasehosting\.googleapis\.com\/v1beta1\/sites\/[a-z0-9-]+\/channels\/live\/releases(\?[^#]*)?$/],
  ['GET', /^https:\/\/firebasehosting\.googleapis\.com\/v1beta1\/sites\/[a-z0-9-]+\/versions\/[a-z0-9]+\/files(\?[^#]*)?$/],
  ['GET', /^https:\/\/firebaserules\.googleapis\.com\/v1\/projects\/[a-z0-9-]+\/releases(\?[^#]*)?$/],
  ['GET', /^https:\/\/firebaserules\.googleapis\.com\/v1\/projects\/[a-z0-9-]+\/rulesets\/[a-z0-9-]+$/],
  ['GET', /^https:\/\/identitytoolkit\.googleapis\.com\/admin\/v2\/projects\/[a-z0-9-]+\/config$/],
  ['POST', /^https:\/\/identitytoolkit\.googleapis\.com\/v1\/projects\/[a-z0-9-]+\/accounts:query$/],
  ['GET', /^https:\/\/firebasestorage\.googleapis\.com\/v1beta\/projects\/[a-z0-9-]+\/buckets(\?[^#]*)?$/],
];

/** Recusa (lança erro) qualquer operação fora da lista fechada. Exportada para os testes. */
export function exigirOperacaoDeLeitura(metodo, url) {
  const permitida = OPERACOES_PERMITIDAS.some(([m, padrao]) => m === metodo && padrao.test(url));
  if (!permitida) throw new Error(`Operação recusada (fora da lista de leitura): ${metodo} ${url}`);
}

/** `eri…`: as 3 primeiras letras e reticências. Nunca devolve o e-mail completo. */
export function mascararEmail(email) {
  if (!email) return '(sem e-mail)';
  return `${String(email).slice(0, 3)}…`;
}

/**
 * Abre uma sessão de leitura com a conta do firebase-tools desta pasta.
 * @param {string} raizDoProjeto pasta que contém o package.json do projeto
 * @param {string} projeto id do projeto Firebase
 */
export async function abrirSessaoDeLeitura(raizDoProjeto, projeto = PROJETO_PRODUCAO) {
  const require = createRequire(path.join(raizDoProjeto, 'package.json'));
  const auth = require('firebase-tools/lib/auth.js');
  const api = require('firebase-tools/lib/api.js');
  const { configstore } = require('firebase-tools/lib/configstore.js');
  // A conta vem só do vínculo explícito desta pasta (`firebase login:use`), nunca da conta padrão
  // global. No Windows, a letra do disco pode vir maiúscula ou minúscula, então a busca ignora a caixa.
  const pasta = path.resolve(raizDoProjeto);
  const mesmaPasta = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
  const chave = Object.keys(configstore.get('activeAccounts') ?? {}).find((p) => mesmaPasta(path.resolve(p), pasta));
  if (!chave) {
    throw new Error('Esta pasta não tem conta do firebase-tools vinculada. Rode "firebase login:use <conta>" na raiz do projeto.');
  }
  const conta = auth.getProjectDefaultAccount(chave);
  if (!conta?.tokens?.refresh_token) {
    throw new Error('A conta vinculada a esta pasta está sem login. Rode "firebase login" na raiz do projeto.');
  }
  let token;
  try {
    ({ access_token: token } = await auth.getAccessToken(conta.tokens.refresh_token, api.getScopes()));
  } catch {
    throw new Error('Não foi possível renovar a credencial do firebase-tools. Rode "firebase login" de novo.');
  }

  async function chamar(metodo, url, corpo, comProjetoDeCota) {
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    if (comProjetoDeCota) headers['x-goog-user-project'] = projeto;
    const resposta = await fetch(url, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined });
    let json = null;
    try { json = await resposta.json(); } catch { json = null; }
    return { status: resposta.status, json };
  }

  /** Faz uma leitura permitida. Algumas APIs exigem o projeto de cota; tenta de novo com ele. */
  async function ler(metodo, url, corpo) {
    exigirOperacaoDeLeitura(metodo, url);
    const r = await chamar(metodo, url, corpo, false);
    if (r.status === 400 || r.status === 403) {
      const r2 = await chamar(metodo, url, corpo, true);
      if (r2.status < 300) return r2;
    }
    return r;
  }

  return { projeto, conta: mascararEmail(conta.user?.email), ler };
}
