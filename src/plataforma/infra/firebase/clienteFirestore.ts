// O Firestore do app (F3-T01; D-20, D-72), separado do `cliente.ts` na F4-T04: o login carrega só o app e o Auth, e
// o SDK do Firestore vem sob demanda, depois do login. Desde a F4-T06.b, a instância é criada pela raiz de composição
// e pode ser descartada: na troca de conta no aparelho, ela é encerrada, o cache apagado e uma nova é criada
// (`cacheDoAparelho.ts`).
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { ambiente } from '../../config/ambienteAtual.js';
import { app } from './cliente';

// Offline primeiro (D-20, A6): os dados ficam no IndexedDB do aparelho, compartilhados entre as abas, e as escritas
// feitas sem rede entram na fila e sobem quando a conexão volta. Sem IndexedDB (navegação privada em alguns
// navegadores), o próprio SDK cai para o cache em memória.
export function criarFirestore(): Firestore {
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  // No build que não usa o emulador, a condição vira `false` e o Vite remove este trecho.
  if (import.meta.env.VITE_USAR_EMULADOR === 'true') {
    const { host, portaFirestore } = ambiente.emulador;
    connectFirestoreEmulator(db, host, portaFirestore);
  }
  return db;
}
