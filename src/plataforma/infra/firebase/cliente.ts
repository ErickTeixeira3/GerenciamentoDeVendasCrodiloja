// Cliente do Firebase (F3-T01; D-20, D-72; plano §4.2). Único lugar que inicializa o app, o Firestore e o Auth.
// Desde a F4-T06.b, o Firestore é criado por `criarFirestore`, chamado pela raiz de composição: na troca de conta no
// aparelho, a instância é encerrada, o cache apagado e uma nova é criada (`cacheDoAparelho.ts`).
// A configuração vem do .env do modo em uso (F0-T04), já conferida pelas travas de `ambienteAtual.js`.
import { initializeApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { ambiente } from '../../config/ambienteAtual.js';

export const app = initializeApp(ambiente.firebase);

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

// Só e-mail e senha: sem o `getAuth`, que traz o login por popup e por redirecionamento (que o app não usa) e
// pesa no bundle. A sessão continua guardada no aparelho como antes (IndexedDB, com o localStorage de reserva).
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });

// No build que não usa o emulador, a condição vira `false` e o Vite remove este trecho.
if (import.meta.env.VITE_USAR_EMULADOR === 'true') {
  const { host, portaAuth } = ambiente.emulador;
  connectAuthEmulator(auth, `http://${host}:${portaAuth}`, { disableWarnings: true });
}

// App Check (F8-T04): preparado e desligado. Liga quando o .env do modo tiver `VITE_APP_CHECK_CHAVE_SITE` (chave do
// reCAPTCHA Enterprise). Com a variável vazia, a condição vira `false` e o build nem inclui o código do App Check.
// A F8-T04 decide o modo de monitoramento e o token de debug do emulador e dos E2E.
if (import.meta.env.VITE_APP_CHECK_CHAVE_SITE) {
  const chave = import.meta.env.VITE_APP_CHECK_CHAVE_SITE;
  void import('firebase/app-check').then(({ initializeAppCheck, ReCaptchaEnterpriseProvider }) =>
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(chave), isTokenAutoRefreshEnabled: true }),
  );
}
