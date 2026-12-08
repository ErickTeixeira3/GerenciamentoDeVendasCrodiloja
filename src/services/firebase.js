import { initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { ambiente } from "../plataforma/config/ambienteAtual.js";

// A configuração vem do arquivo .env do modo em uso (F0-T04), não mais do código.
const app = initializeApp(ambiente.firebase);

export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

// No build de produção a condição vira `false` e o Vite remove este trecho.
if (import.meta.env.VITE_USAR_EMULADOR === "true") {
  const { host, portaFirestore, portaAuth } = ambiente.emulador;
  connectFirestoreEmulator(db, host, portaFirestore);
  connectAuthEmulator(auth, `http://${host}:${portaAuth}`, { disableWarnings: true });
}
