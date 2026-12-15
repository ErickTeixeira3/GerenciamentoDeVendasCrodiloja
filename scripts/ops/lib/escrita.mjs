// Escrita no Firestore, só para a restauração (F0-T03, plano §3.4).
//
// A única escrita aceita é o `commit` que grava documentos inteiros de um plano já simulado:
// cada escrita é um `update` com pré-condição (`exists: false` para criar, `updateTime` para
// sobrescrever) e com o nome de um documento do plano. Excluir, transformar campos ou gravar
// fora do plano é recusado antes de sair da máquina. Na produção, o token fica só em memória.
import { abrirChamadas } from './credencial.mjs';
import { PROJETO_HML } from './homologacao.mjs';
import { PROJETO_PRODUCAO } from './leitura.mjs';

/** Projetos na nuvem em que a restauração pode gravar. */
export const PROJETOS_COM_ESCRITA = new Set([PROJETO_PRODUCAO, PROJETO_HML]);

export const LIMITE_DO_LOTE = 500;

/** Raiz da API REST do Firestore de um projeto, na nuvem ou no emulador. */
export function raizDaApi(projeto, host = 'https://firestore.googleapis.com') {
  return `${host}/v1/projects/${projeto}/databases/(default)`;
}

/**
 * Recusa (lança erro) qualquer chamada que não seja o commit de documentos do plano.
 * @param {{ metodo: string, url: string, corpo: any, projeto: string, raiz: string, permitidos: Set<string> }} p
 */
export function exigirEscritaDeRestauracao({ metodo, url, corpo, projeto, raiz, permitidos }) {
  const recusar = (motivo) => {
    throw new Error(`Escrita recusada: ${motivo}`);
  };
  if (metodo !== 'POST' || url !== `${raiz}/documents:commit`)
    recusar(`${metodo} ${url} não é o commit do projeto ${projeto}.`);
  const chaves = Object.keys(corpo ?? {});
  if (chaves.length !== 1 || chaves[0] !== 'writes' || !Array.isArray(corpo.writes))
    recusar('o corpo só pode ter "writes".');
  if (corpo.writes.length === 0 || corpo.writes.length > LIMITE_DO_LOTE)
    recusar(`o lote precisa ter de 1 a ${LIMITE_DO_LOTE} escritas.`);
  const prefixo = `projects/${projeto}/databases/(default)/documents/`;
  for (const escrita of corpo.writes) {
    if (Object.keys(escrita).sort().join(',') !== 'currentDocument,update')
      recusar('cada escrita precisa ser só "update" com "currentDocument".');
    const { update, currentDocument } = escrita;
    if (Object.keys(update).sort().join(',') !== 'fields,name') recusar('o "update" só pode ter "name" e "fields".');
    if (typeof update.name !== 'string' || !update.name.startsWith(prefixo))
      recusar(`documento fora do projeto ${projeto}.`);
    if (!permitidos.has(update.name)) recusar('documento fora do plano simulado.');
    const condicao = Object.keys(currentDocument ?? {}).join(',');
    const valida =
      (condicao === 'exists' && currentDocument.exists === false) ||
      (condicao === 'updateTime' && typeof currentDocument.updateTime === 'string');
    if (!valida) recusar('a pré-condição precisa ser "exists: false" ou um "updateTime".');
  }
}

/**
 * Trava do desfazer de uma migração (F6-T04, plano §6.2): além das escritas da restauração, aceita `delete` de um
 * documento do plano, sempre com o `updateTime` gravado pela migração como pré-condição. Se o documento mudou depois
 * da migração, o Firestore recusa o lote inteiro.
 * @param {{ metodo: string, url: string, corpo: any, projeto: string, raiz: string, permitidos: Set<string> }} p
 */
export function exigirEscritaDoDesfazer(p) {
  const recusar = (motivo) => {
    throw new Error(`Escrita recusada: ${motivo}`);
  };
  if (p.metodo !== 'POST' || p.url !== `${p.raiz}/documents:commit`)
    recusar(`${p.metodo} ${p.url} não é o commit do projeto ${p.projeto}.`);
  const chaves = Object.keys(p.corpo ?? {});
  if (chaves.length !== 1 || chaves[0] !== 'writes' || !Array.isArray(p.corpo.writes))
    recusar('o corpo só pode ter "writes".');
  if (p.corpo.writes.length === 0 || p.corpo.writes.length > LIMITE_DO_LOTE)
    recusar(`o lote precisa ter de 1 a ${LIMITE_DO_LOTE} escritas.`);
  const prefixo = `projects/${p.projeto}/databases/(default)/documents/`;
  const restauracoes = [];
  for (const e of p.corpo.writes) {
    if (!e || !('delete' in e)) {
      restauracoes.push(e);
      continue;
    }
    if (Object.keys(e).sort().join(',') !== 'currentDocument,delete')
      recusar('cada exclusão precisa ser só "delete" com "currentDocument".');
    if (typeof e.delete !== 'string' || !e.delete.startsWith(prefixo))
      recusar(`documento fora do projeto ${p.projeto}.`);
    if (!p.permitidos.has(e.delete)) recusar('documento fora do plano simulado.');
    const condicao = Object.keys(e.currentDocument ?? {}).join(',');
    if (condicao !== 'updateTime' || typeof e.currentDocument.updateTime !== 'string')
      recusar('a pré-condição de uma exclusão precisa ser um "updateTime".');
  }
  if (restauracoes.length) exigirEscritaDeRestauracao({ ...p, corpo: { writes: restauracoes } });
}

/** Sessão de escrita na produção ou na homologação, com a conta do firebase-tools desta pasta. */
export async function abrirSessaoDeEscrita(raizDoProjeto, projeto) {
  if (!PROJETOS_COM_ESCRITA.has(projeto))
    throw new Error(`Escrita recusada: o projeto ${projeto} não é a produção nem a homologação.`);
  const raiz = raizDaApi(projeto);
  const { conta, chamar } = await abrirChamadas(raizDoProjeto, projeto);
  /** Grava um lote do plano (`exigir`: a trava; padrão, a da restauração). Se a API pedir o projeto de cota (400 ou 403), nada foi gravado e tenta de novo com ele. */
  async function gravar(writes, permitidos, exigir = exigirEscritaDeRestauracao) {
    const url = `${raiz}/documents:commit`;
    const corpo = { writes };
    exigir({ metodo: 'POST', url, corpo, projeto, raiz, permitidos });
    const r = await chamar('POST', url, corpo, false);
    if (r.status === 400 || r.status === 403) {
      const motivo = r.json?.error?.status;
      if (motivo !== 'FAILED_PRECONDITION' && motivo !== 'INVALID_ARGUMENT') return chamar('POST', url, corpo, true);
    }
    return r;
  }
  return { conta, gravar };
}
