// Adaptadores do navegador para a raiz de composição do app (F3-T09; D-72): Firestore com cache persistente,
// relógio do aparelho, ids gerados no aparelho, `localStorage` e o Auth (F3-T05). Montada uma vez, na primeira vez que é pedida.
// `sessaoDaContaAtual` é a sessão que a fachada antiga (`firestoreService.js`) usa até a F4, quando o
// `EmpresaLojaGate` passa a abrir e descartar a sessão.
import { criarComposicaoDoApp, type ComposicaoDaSessao, type ComposicaoDoApp } from './composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import {
  criarArmazenamentoDoNavegador,
  criarGeradorAleatorio,
  RELOGIO_DO_SISTEMA,
} from '@plataforma/infra/adaptadores';
import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
import { criarAutenticacaoFirebase } from '@plataforma/infra/auth/firebase';
import { auth, db } from '@plataforma/infra/firebase/cliente';
import { CONTEXTO_DA_RAIZ, criarFonteFirestore } from '@plataforma/infra/fonteDeDados';
import { VERSAO_GRAVADA } from '@plataforma/config/versao';

let composicao: ComposicaoDoApp | null = null;

export function composicaoDoApp(): ComposicaoDoApp {
  composicao ??= criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => criarFonteFirestore(db, colecoes),
    relogio: RELOGIO_DO_SISTEMA,
    geradorDeId: criarGeradorAleatorio(),
    armazenamento: criarArmazenamentoDoNavegador(),
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: criarAutenticacaoFirebase(auth),
    appVersao: VERSAO_GRAVADA,
  });
  return composicao;
}

/** O Auth do app (F3-T05): as telas antigas entram, saem e observam a conta por aqui. */
export const autenticacao = (): Autenticacao => composicaoDoApp().adaptadores.autenticacao;

let sessao: { readonly uid: string; readonly composicao: ComposicaoDaSessao } | null = null;

/** A sessão da conta logada, na loja de hoje (raiz). Outra conta abre outra sessão. */
export function sessaoDaContaAtual(): ComposicaoDaSessao {
  const uid = autenticacao().contaAtual()?.uid || 'sem-conta';
  if (sessao?.uid !== uid) sessao = { uid, composicao: composicaoDoApp().abrirSessao({ uid, ...CONTEXTO_DA_RAIZ }) };
  return sessao.composicao;
}
