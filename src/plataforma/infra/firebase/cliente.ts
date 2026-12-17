// Cliente do Firebase (F3-T01; D-20, D-72; plano §4.2). Único lugar que inicializa o app e o Auth. O Firestore fica em
// `clienteFirestore.ts` desde a F4-T04, para o login não carregar o SDK dele.
// A configuração vem do .env do modo em uso (F0-T04), já conferida pelas travas de `ambienteAtual.js`.
import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { ambiente } from '../../config/ambienteAtual.js';

export const app = initializeApp(ambiente.firebase);

// Só e-mail e senha: sem o `getAuth`, que traz o login por popup e por redirecionamento (que o app não usa) e
// pesa no bundle. A sessão continua guardada no aparelho como antes (IndexedDB, com o localStorage de reserva).
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });

// No build que não usa o emulador, a condição vira `false` e o Vite remove este trecho.
if (import.meta.env.VITE_USAR_EMULADOR === 'true') {
  const { host, portaAuth } = ambiente.emulador;
  connectAuthEmulator(auth, `http://${host}:${portaAuth}`, { disableWarnings: true });
}

import { configurarAppCheck } from './appCheck';

// App Check (F8-T04): provedor reCAPTCHA Enterprise com suporte a token de debug para emulador e E2E.
// Com `VITE_APP_CHECK_CHAVE_SITE` vazia, a condição fica desligada e o SDK não entra no build.
if (import.meta.env.VITE_APP_CHECK_CHAVE_SITE) {
  configurarAppCheck(app, {
    VITE_APP_CHECK_CHAVE_SITE: import.meta.env.VITE_APP_CHECK_CHAVE_SITE,
    VITE_APP_CHECK_DEBUG_TOKEN: import.meta.env.VITE_APP_CHECK_DEBUG_TOKEN,
  });
}
