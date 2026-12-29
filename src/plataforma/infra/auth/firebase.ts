// Adaptador do Firebase Auth para a porta `Autenticacao` (F3-T05; D-72). É o único lugar do app que chama o
// `firebase/auth` depois da inicialização (`firebase/cliente.ts`). Os erros viram `ErroApp` por `erroDoFirebase`.
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import type { Autenticacao, ContaLogada } from '../../aplicacao/autenticacao';
import { falha, sucesso } from '../../dominio/erros';
import { erroDoFirebase } from '../firebase/erros';

const contaDe = (usuario: User): ContaLogada => ({ uid: usuario.uid, email: usuario.email });

export function criarAutenticacaoFirebase(auth: Auth): Autenticacao {
  return {
    contaAtual: () => (auth.currentUser ? contaDe(auth.currentUser) : null),
    observarConta: (aoMudar) => onAuthStateChanged(auth, (usuario) => aoMudar(usuario ? contaDe(usuario) : null)),
    async entrar(email, senha) {
      try {
        const credencial = await signInWithEmailAndPassword(auth, email, senha);
        return sucesso(contaDe(credencial.user));
      } catch (e) {
        return falha(erroDoFirebase(e));
      }
    },
    async sair() {
      try {
        await signOut(auth);
        return sucesso(undefined);
      } catch (e) {
        return falha(erroDoFirebase(e));
      }
    },
    async ehAdminPlataforma() {
      const usuario = auth.currentUser;
      if (!usuario) return false;
      try {
        const token = await usuario.getIdTokenResult();
        return token.claims['plataformaAdmin'] === true;
      } catch (e) {
        // Sem rede, a claim não é conferida, como antes; outra falha volta com o motivo (F14-T05, AF-51).
        const erro = erroDoFirebase(e);
        if (erro.codigo === 'rede.indisponivel') return false;
        throw erro;
      }
    },
    async enviarRedefinicaoDeSenha(email) {
      try {
        await sendPasswordResetEmail(auth, email);
        return sucesso(undefined);
      } catch (e) {
        return falha(erroDoFirebase(e));
      }
    },
    async criarConta(email, senha) {
      try {
        const credencial = await createUserWithEmailAndPassword(auth, email, senha);
        return sucesso(contaDe(credencial.user));
      } catch (e) {
        return falha(erroDoFirebase(e));
      }
    },
  };
}
