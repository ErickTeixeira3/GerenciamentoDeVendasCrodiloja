// Regras do deploy com trava (F0-T11). Funções puras, para os testes.
//
// - `deploy:hml` publica no crodiloja-hml sem confirmação.
// - `deploy:prod` só publica um commit (cópia de trabalho limpa), com o código de confirmação do
//   protocolo do AGENTS.md §6, e faz o backup da produção antes.
// - O predeploy do firebase.json repete a trava: um `firebase deploy` direto na produção aborta.
import crypto from 'node:crypto';
import { PROJETO_HML } from '../../ops/lib/homologacao.mjs';
import { PROJETO_PRODUCAO } from '../../ops/lib/leitura.mjs';

/** Ambientes que recebem deploy: projeto e modo do build do Vite (`production` é o padrão). */
export const AMBIENTES = Object.freeze({
  hml: { projeto: PROJETO_HML, modo: 'hml', confirmacao: false },
  producao: { projeto: PROJETO_PRODUCAO, modo: 'production', confirmacao: true },
});

export const ALVOS = Object.freeze(['hosting', 'firestore:rules', 'firestore:indexes']);

/** Variável que o `publicar.mjs` passa ao predeploy depois da confirmação: o SHA do commit. */
export const VARIAVEL_DA_CONFIRMACAO = 'CRODILOJA_DEPLOY_PROD';

/**
 * @param {string} nome `hml` ou `producao`
 */
export function ambiente(nome) {
  const a = AMBIENTES[/** @type {keyof typeof AMBIENTES} */ (nome)];
  if (!Object.hasOwn(AMBIENTES, nome) || !a) throw new Error('O ambiente é "hml" ou "producao".');
  return a;
}

/**
 * Alvos do `--so`, separados por vírgula, sem repetição e na ordem de ALVOS.
 * @param {string | undefined} texto
 */
export function lerAlvos(texto) {
  if (texto === undefined) return [...ALVOS];
  const pedidos = texto.split(',').map((t) => t.trim());
  const invalidos = pedidos.filter((t) => !ALVOS.includes(t));
  if (invalidos.length || pedidos.length === 0) {
    throw new Error(
      `--so aceita ${ALVOS.join(', ')}, separados por vírgula. Recusado: ${invalidos.join(', ') || '(vazio)'}.`,
    );
  }
  return ALVOS.filter((a) => pedidos.includes(a));
}

/**
 * Modo do build para o projeto que o firebase-tools está publicando. Projeto desconhecido é recusado,
 * para um deploy nunca levar a configuração de um ambiente para outro.
 * @param {string | undefined} projeto
 */
export function modoDoBuild(projeto) {
  const a = Object.values(AMBIENTES).find((x) => x.projeto === projeto);
  if (!a)
    throw new Error(`Projeto sem deploy configurado: ${projeto ?? '(nenhum)'}. Use npm run deploy:hml ou deploy:prod.`);
  return a.modo;
}

/**
 * Código de confirmação do deploy na produção: muda se mudar o projeto, o commit ou os alvos.
 * @param {{ projeto: string, commit: string, alvos: string[] }} p
 * @returns {string} 8 caracteres hexadecimais maiúsculos
 */
export function codigoDoDeploy({ projeto, commit, alvos }) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ acao: 'deploy', projeto, commit, alvos }))
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();
}

/**
 * Trava do predeploy: na produção, só passa com a confirmação do `publicar.mjs` para o commit atual e
 * com a cópia de trabalho limpa. Devolve o motivo da recusa, ou null.
 * @param {{ projeto: string | undefined, commit: string, sujo: boolean, confirmado: string | undefined }} p
 */
export function motivoParaBarrar({ projeto, commit, sujo, confirmado }) {
  if (projeto !== PROJETO_PRODUCAO) return null;
  if (confirmado !== commit) return 'Deploy na produção só por "npm run deploy:prod", com o código de confirmação.';
  if (sujo) return 'A produção só recebe um commit: há mudanças não commitadas.';
  return null;
}

/** Troca e-mails por `abc…`, para a saída do firebase-tools nunca mostrar um e-mail completo. */
export function mascararEmails(/** @type {string} */ texto) {
  return texto.replace(/([A-Za-z0-9._%+-]{1,3})[A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '$1…');
}
