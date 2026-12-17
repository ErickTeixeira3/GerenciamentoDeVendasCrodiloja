// Tradução dos erros do Firebase para os códigos do app (F3-T01; D-72; plano §4.4). Sem importar o SDK: lê só o
// `code` do erro, para valer também nos testes e nos scripts.
import { ERRO_INESPERADO, erroApp, ehErroApp, type ErroApp } from '../../dominio/erros';

/** Códigos do Firestore (`FirestoreError.code`) e do Auth (`auth/...`) → código do app. */
const CODIGOS: Readonly<Record<string, string>> = {
  'permission-denied': 'acesso.negado',
  unauthenticated: 'sessao.expirada',
  aborted: 'concorrencia.conflito',
  'failed-precondition': 'concorrencia.conflito',
  unavailable: 'rede.indisponivel',
  'deadline-exceeded': 'rede.indisponivel',
  'resource-exhausted': 'cota.esgotada',
  'not-found': 'documento.inexistente',
  'invalid-argument': 'dados.invalidos',
  'auth/invalid-credential': 'login.credenciaisInvalidas',
  'auth/wrong-password': 'login.credenciaisInvalidas',
  'auth/user-not-found': 'login.credenciaisInvalidas',
  'auth/invalid-email': 'login.emailInvalido',
  'auth/user-disabled': 'login.contaDesativada',
  'auth/too-many-requests': 'login.muitasTentativas',
  'auth/network-request-failed': 'rede.indisponivel',
  'auth/email-already-in-use': 'login.emailEmUso',
  'auth/weak-password': 'login.senhaFraca',
  'auth/operation-not-allowed': 'login.cadastroDesativado',
};

function codigoDaCausa(causa: unknown): string | undefined {
  if (typeof causa !== 'object' || causa === null || !('code' in causa)) return undefined;
  return typeof causa.code === 'string' ? causa.code : undefined;
}

/**
 * Converte qualquer erro em `ErroApp`. Um `ErroApp` passa como está; um código do Firebase conhecido vira o código
 * do app; o resto vira `erro.inesperado`, com o código original em `detalhes`.
 */
export function erroDoFirebase(causa: unknown): ErroApp {
  if (ehErroApp(causa)) return causa;
  const codigoFirebase = codigoDaCausa(causa);
  const codigo = codigoFirebase === undefined ? undefined : CODIGOS[codigoFirebase];
  if (codigo) return erroApp(codigo, { causa });
  return erroApp(ERRO_INESPERADO, codigoFirebase ? { causa, detalhes: { codigoFirebase } } : { causa });
}
