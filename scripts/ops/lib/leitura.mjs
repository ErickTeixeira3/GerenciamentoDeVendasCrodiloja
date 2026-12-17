// Acesso SOMENTE LEITURA às APIs do Firebase (F0-T03).
//
// - A credencial é a conta do firebase-tools vinculada à pasta do projeto (`credencial.mjs`). O
//   token de acesso existe só em memória: nunca é impresso, gravado ou incluído em mensagens de erro.
// - Toda chamada passa por uma lista fechada de operações de leitura (GET e endpoints de
//   listagem ou consulta). Qualquer outra é recusada antes de sair da máquina.
import { abrirChamadas, mascararEmail } from './credencial.mjs';

export { mascararEmail };
export const PROJETO_PRODUCAO = 'crodiloja-599eb';

const FIRESTORE = String.raw`https://firestore\.googleapis\.com/v1/projects/[a-z0-9-]+/databases/\(default\)`;

/** Operações de leitura permitidas: [método, padrão da URL]. */
const OPERACOES_PERMITIDAS = [
  ['GET', new RegExp(`^${FIRESTORE}$`)],
  ['GET', new RegExp(`^${FIRESTORE}/collectionGroups/-/indexes(\\?[^#]*)?$`)],
  ['GET', new RegExp(`^${FIRESTORE}/documents/[^?#:]+(\\?[^#]*)?$`)],
  ['POST', new RegExp(`^${FIRESTORE}/documents(/[^?#:]+)?:(listCollectionIds|runQuery|runAggregationQuery)$`)],
  [
    'GET',
    /^https:\/\/firebasehosting\.googleapis\.com\/v1beta1\/sites\/[a-z0-9-]+\/channels\/live\/releases(\?[^#]*)?$/,
  ],
  [
    'GET',
    /^https:\/\/firebasehosting\.googleapis\.com\/v1beta1\/sites\/[a-z0-9-]+\/versions\/[a-z0-9]+\/files(\?[^#]*)?$/,
  ],
  ['GET', /^https:\/\/firebaserules\.googleapis\.com\/v1\/projects\/[a-z0-9-]+\/releases(\?[^#]*)?$/],
  ['GET', /^https:\/\/firebaserules\.googleapis\.com\/v1\/projects\/[a-z0-9-]+\/rulesets\/[a-z0-9-]+$/],
  ['GET', /^https:\/\/identitytoolkit\.googleapis\.com\/admin\/v2\/projects\/[a-z0-9-]+\/config$/],
  ['POST', /^https:\/\/identitytoolkit\.googleapis\.com\/v1\/projects\/[a-z0-9-]+\/accounts:query$/],
  ['GET', /^https:\/\/firebasestorage\.googleapis\.com\/v1beta\/projects\/[a-z0-9-]+\/buckets(\?[^#]*)?$/],
  ['GET', /^https:\/\/monitoring\.googleapis\.com\/v3\/projects\/[a-z0-9-]+\/timeSeries(\?[^#]*)?$/],
];

/** Recusa (lança erro) qualquer operação fora da lista fechada. Exportada para os testes. */
export function exigirOperacaoDeLeitura(metodo, url) {
  const permitida = OPERACOES_PERMITIDAS.some(([m, padrao]) => m === metodo && padrao.test(url));
  if (!permitida) throw new Error(`Operação recusada (fora da lista de leitura): ${metodo} ${url}`);
}

/**
 * Abre uma sessão de leitura com a conta do firebase-tools desta pasta.
 * @param {string} raizDoProjeto pasta que contém o package.json do projeto
 * @param {string} projeto id do projeto Firebase
 */
export async function abrirSessaoDeLeitura(raizDoProjeto, projeto = PROJETO_PRODUCAO) {
  const { conta, chamar } = await abrirChamadas(raizDoProjeto, projeto);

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

  return { projeto, conta, ler };
}
