// O contrato das portas da plataforma no Firestore do emulador (F15-T01; AF-35, DoD-15): os mesmos casos do adaptador
// em memória (`tests/unidade/contratoEmMemoria.test.ts`). O aparelho entra como dono do banco, que as regras não
// conferem: aqui se testa o adaptador; as regras têm os testes delas (`tests/rules/`) e os fluxos desta pasta.
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  initializeFirestore,
  memoryLocalCache,
  memoryLruGarbageCollector,
  terminate,
  type Firestore,
} from 'firebase/firestore';
import { afterEach } from 'vitest';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { criarFonteFirestore } from '@plataforma/infra/fonteDeDados';

import { configuracaoDoEmulador } from '../../scripts/emu/portas.mjs';
import { emuladorDaInstancia } from '../../scripts/seed/lib/carga.mjs';
import { campos } from '../e2e/suporte/dados';
import { COLECOES_DO_CONTRATO, comDatas, type AmbienteDoContrato } from '../suporte/contrato/ambiente';
import { contratoDoLeitor } from '../suporte/contrato/leitor';
import { contratoDasParticipacoes, contratoDasPortasBase } from '../suporte/contrato/portasBase';
import { contratoDaUnidadeDeTrabalho } from '../suporte/contrato/unidadeDeTrabalho';
import { apagarDocumentos } from './suporte';

const { projeto, emuladores } = configuracaoDoEmulador(process.env);
const emulador = emuladorDaInstancia(process.env);
const abertos: { readonly app: FirebaseApp; readonly db: Firestore }[] = [];
let aparelhos = 0;

/** Um cliente novo do SDK. O cache guarda o que foi lido, como o persistente do app (o padrão em memória descarta). */
function abrir(): Firestore {
  aparelhos += 1;
  const app = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, `contrato-${aparelhos}`);
  const db = initializeFirestore(app, {
    localCache: memoryLocalCache({ garbageCollector: memoryLruGarbageCollector() }),
  });
  connectFirestoreEmulator(db, emuladores.firestore.host, emuladores.firestore.port, { mockUserToken: 'owner' });
  abertos.push({ app, db });
  return db;
}

async function criarAmbiente(): Promise<AmbienteDoContrato> {
  await apagarDocumentos();
  const aparelho = abrir();
  const conferente = abrir();
  return {
    fonte: criarFonteFirestore(aparelho, COLECOES_DO_CONTRATO),
    semear: (caminho, dados) => emulador.gravar([{ caminho, fields: campos(dados as never) }]),
    async ler(caminho) {
      const snap = await getDocFromServer(doc(conferente, caminho));
      return snap.exists() ? (comDatas(snap.data()) as Dados) : null;
    },
    semRede: () => disableNetwork(aparelho),
    comRede: () => enableNetwork(aparelho),
  };
}

afterEach(async () => {
  for (const { app, db } of abertos.splice(0)) {
    await terminate(db);
    await deleteApp(app);
  }
});

contratoDaUnidadeDeTrabalho(criarAmbiente);
contratoDoLeitor(criarAmbiente);
contratoDasParticipacoes(criarAmbiente);
contratoDasPortasBase(criarAmbiente);
