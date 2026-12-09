// Credencial do firebase-tools vinculada à pasta do projeto (F0-T03).
//
// Use só por meio de `leitura.mjs` e `escrita.mjs`, que aplicam as listas fechadas de operações.
// O token de acesso existe só nesta closure: nunca é impresso, gravado ou devolvido.
import { createRequire } from 'node:module';
import path from 'node:path';

/** `eri…`: as 3 primeiras letras e reticências. Nunca devolve o e-mail completo. */
export function mascararEmail(email) {
  if (!email) return '(sem e-mail)';
  return `${String(email).slice(0, 3)}…`;
}

/**
 * Abre a credencial da pasta e devolve a conta (mascarada) e uma função de chamada autenticada.
 * @param {string} raizDoProjeto pasta que contém o package.json do projeto
 * @param {string} projeto id do projeto Firebase, usado como projeto de cota quando a API exige
 */
export async function abrirChamadas(raizDoProjeto, projeto) {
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
    throw new Error(
      'Esta pasta não tem conta do firebase-tools vinculada. Rode "firebase login:use <conta>" na raiz do projeto.',
    );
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

  /** Chamada autenticada. `comProjetoDeCota` envia o projeto de cota, que algumas APIs exigem. */
  async function chamar(metodo, url, corpo, comProjetoDeCota = false) {
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    if (comProjetoDeCota) headers['x-goog-user-project'] = projeto;
    // O método vem de uma variável, e só o POST leva corpo: o aviso de "body num GET" não se aplica.
    // oxlint-disable-next-line unicorn/no-invalid-fetch-options
    const resposta = await fetch(url, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined });
    let json = null;
    try {
      json = await resposta.json();
    } catch {
      json = null;
    }
    return { status: resposta.status, json };
  }

  return { conta: mascararEmail(conta.user?.email), chamar };
}
