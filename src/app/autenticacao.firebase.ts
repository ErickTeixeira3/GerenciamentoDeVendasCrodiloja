// O Auth do app (F3-T05), separado de `composicao.firebase.ts` na F4-T04: a abertura (o login) carrega só o Auth; o
// Firestore, os gates e o shell vêm sob demanda depois do login (`AppDaConta.tsx`).
import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
import { criarAutenticacaoFirebase } from '@plataforma/infra/auth/firebase';
import { auth } from '@plataforma/infra/firebase/cliente';

let autenticacaoDoApp: Autenticacao | null = null;

/** O Auth do app: as telas entram, saem e observam a conta por aqui. */
export const autenticacao = (): Autenticacao => (autenticacaoDoApp ??= criarAutenticacaoFirebase(auth));
