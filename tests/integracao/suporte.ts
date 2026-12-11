// Integração no emulador (F3-T06; DoD-15): cada "aparelho" é um cliente do SDK modular com cache próprio, ligado ao
// emulador da instância (`npm run test:integracao`, que o sobe). A conta entra pelo `mockUserToken`, com um uid da
// equipe, porque o emulador carrega as regras de contenção (R-0006). Os repositórios e os casos de uso são os da raiz
// de composição do app, no layout `raiz` (o de hoje). Dados sintéticos; nada aqui toca outro projeto.
import { createServer } from 'node:net';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  initializeFirestore,
  memoryLocalCache,
  setDoc,
  terminate,
} from 'firebase/firestore';
import { criarComposicaoDoApp, type ComposicaoDaSessao, type ComposicaoDoApp } from '@app/composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { criarArmazenamentoEmMemoria, criarGeradorAleatorio, RELOGIO_DO_SISTEMA } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { CONTEXTO_DA_RAIZ, criarFonteFirestore } from '@plataforma/infra/fonteDeDados';
import { configuracaoDoEmulador } from '../../scripts/emu/portas.mjs';

/** Um dos uids de `firestore.rules` (as regras de contenção só aceitam as contas da equipe). */
export const CONTA = Object.freeze({ uid: 'Lul5uQB8UNNxoDjoSF8DfjFKvUE3', email: 'equipe@teste.local' });
export const APP_VERSAO = '0.0.0+integracao';

const { projeto, emuladores } = configuracaoDoEmulador(process.env);
const { host, port } = emuladores.firestore;

export interface Aparelho {
  readonly app: ComposicaoDoApp;
  readonly sessao: ComposicaoDaSessao;
  /** Lê do servidor, sem passar pelo cache do aparelho. */
  ler(caminho: string): Promise<Record<string, unknown> | null>;
  /** Grava direto (preparação dos testes). */
  semear(caminho: string, dados: Record<string, unknown>): Promise<void>;
  semRede(): Promise<void>;
  comRede(): Promise<void>;
  encerrar(): Promise<void>;
}

let aparelhos = 0;

/**
 * Um aparelho novo. Com `porta`, o cliente aponta para uma porta sem servidor: é a falta de rede para as transações,
 * que o `disableNetwork` do SDK não bloqueia.
 */
export function criarAparelho(porta: number = port): Aparelho {
  aparelhos += 1;
  const app = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, `aparelho-${aparelhos}`);
  const db = initializeFirestore(app, { localCache: memoryLocalCache() });
  connectFirestoreEmulator(db, host, porta, { mockUserToken: { sub: CONTA.uid, email: CONTA.email } });
  const composicao = criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => criarFonteFirestore(db, colecoes),
    relogio: RELOGIO_DO_SISTEMA,
    geradorDeId: criarGeradorAleatorio(),
    armazenamento: criarArmazenamentoEmMemoria(),
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: criarAutenticacaoEmMemoria([], CONTA),
    appVersao: APP_VERSAO,
    participacoes: criarParticipacoesEmMemoria(),
  });
  return {
    app: composicao,
    sessao: composicao.abrirSessao(CONTA, CONTEXTO_DA_RAIZ),
    async ler(caminho) {
      const snap = await getDocFromServer(doc(db, caminho));
      return snap.exists() ? snap.data() : null;
    },
    semear: (caminho, dados) => setDoc(doc(db, caminho), dados),
    semRede: () => disableNetwork(db),
    comRede: () => enableNetwork(db),
    async encerrar() {
      await terminate(db);
      await deleteApp(app);
    },
  };
}

/** Apaga todos os documentos do projeto do emulador (endpoint do próprio emulador). */
export async function limparEmulador(): Promise<void> {
  const resposta = await fetch(`http://${host}:${port}/emulator/v1/projects/${projeto}/databases/(default)/documents`, {
    method: 'DELETE',
  });
  if (!resposta.ok) throw new Error(`Falha ao limpar o emulador: ${resposta.status}`);
}

/** Espera o primeiro aviso de um listener que satisfaça a condição. */
export function esperarAviso<T>(
  ouvir: (aoMudar: (valor: T) => void, aoFalhar: (erro: unknown) => void) => () => void,
  condicao: (valor: T) => boolean,
): Promise<T> {
  return new Promise((resolver, rejeitar) => {
    let parar: (() => void) | null = null;
    let pronto = false;
    parar = ouvir(
      (valor) => {
        if (pronto || !condicao(valor)) return;
        pronto = true;
        resolver(valor);
        queueMicrotask(() => parar?.());
      },
      (erro) => rejeitar(erro instanceof Error ? erro : new Error(String(erro))),
    );
  });
}

/** Uma porta local sem nada escutando. */
export function portaSemServidor(): Promise<number> {
  return new Promise((resolver, rejeitar) => {
    const servidor = createServer();
    servidor.once('error', rejeitar);
    servidor.listen(0, host, () => {
      const endereco = servidor.address();
      servidor.close(() =>
        typeof endereco === 'object' && endereco ? resolver(endereco.port) : rejeitar(new Error('porta')),
      );
    });
  });
}
