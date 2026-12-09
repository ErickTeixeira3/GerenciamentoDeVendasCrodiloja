// Chamadas de administração da homologação `crodiloja-hml` (F0-T08, D-39).
//
// Lista fechada, como a de leitura (leitura.mjs) e a de escrita (escrita.mjs): só operações no projeto
// de homologação, nunca na produção. Qualquer outra é recusada antes de sair da máquina. O token do
// firebase-tools fica só em memória (credencial.mjs).
import { abrirChamadas } from './credencial.mjs';
import { PROJETO_PRODUCAO } from './leitura.mjs';

export const PROJETO_HML = 'crodiloja-hml';

const API = {
  servicos: `https://serviceusage.googleapis.com/v1/projects/${PROJETO_HML}/services`,
  bancos: `https://firestore.googleapis.com/v1/projects/${PROJETO_HML}/databases`,
  auth: `https://identitytoolkit.googleapis.com`,
};
const exato = (/** @type {string} */ texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Operações permitidas: [método, padrão da URL]. */
const OPERACOES = /** @type {[string, RegExp][]} */ ([
  ['POST', new RegExp(`^${exato(API.servicos)}/(firestore|identitytoolkit)\\.googleapis\\.com:enable$`)],
  ['GET', /^https:\/\/serviceusage\.googleapis\.com\/v1\/operations\/[\w.-]+$/],
  ['GET', new RegExp(`^${exato(`${API.bancos}/(default)`)}$`)],
  ['POST', new RegExp(`^${exato(`${API.bancos}?databaseId=(default)`)}$`)],
  ['POST', new RegExp(`^${exato(`${API.auth}/v2/projects/${PROJETO_HML}/identityPlatform:initializeAuth`)}$`)],
  ['GET', new RegExp(`^${exato(`${API.auth}/admin/v2/projects/${PROJETO_HML}/config`)}$`)],
  ['PATCH', new RegExp(`^${exato(`${API.auth}/admin/v2/projects/${PROJETO_HML}/config?updateMask=`)}[\\w.,]+$`)],
  ['POST', new RegExp(`^${exato(`${API.auth}/v1/projects/${PROJETO_HML}/accounts`)}(:update|:lookup)?$`)],
]);

/** Recusa (lança erro) qualquer chamada fora da lista, e qualquer menção à produção. */
export function exigirOperacaoNaHomologacao(/** @type {string} */ metodo, /** @type {string} */ url) {
  if (url.includes(PROJETO_PRODUCAO)) throw new Error(`Operação recusada: cita a produção (${metodo} ${url}).`);
  if (!OPERACOES.some(([m, padrao]) => m === metodo && padrao.test(url)))
    throw new Error(`Operação recusada (fora da lista da homologação): ${metodo} ${url}`);
}

/** URLs das operações, para os scripts não montarem texto solto. */
export const URLS = {
  habilitar: (/** @type {'firestore' | 'identitytoolkit'} */ servico) =>
    `${API.servicos}/${servico}.googleapis.com:enable`,
  operacao: (/** @type {string} */ nome) => `https://serviceusage.googleapis.com/v1/${nome}`,
  banco: `${API.bancos}/(default)`,
  criarBanco: `${API.bancos}?databaseId=(default)`,
  iniciarAuth: `${API.auth}/v2/projects/${PROJETO_HML}/identityPlatform:initializeAuth`,
  configDoAuth: `${API.auth}/admin/v2/projects/${PROJETO_HML}/config`,
  contas: `${API.auth}/v1/projects/${PROJETO_HML}/accounts`,
};

/** Sessão de administração da homologação, com a conta do firebase-tools desta pasta. */
export async function abrirSessaoNaHomologacao(/** @type {string} */ raizDoProjeto) {
  const { conta, chamar } = await abrirChamadas(raizDoProjeto, PROJETO_HML);
  /** Chamada permitida, sempre com o projeto de cota, que as APIs de administração exigem. */
  async function executar(/** @type {string} */ metodo, /** @type {string} */ url, /** @type {unknown} */ corpo) {
    exigirOperacaoNaHomologacao(metodo, url);
    return chamar(metodo, url, corpo, true);
  }
  return { conta, executar };
}
