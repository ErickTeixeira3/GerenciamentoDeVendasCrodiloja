// Adaptadores do navegador para a raiz de composição do app (F3-T09; D-72): Firestore com cache persistente,
// relógio do aparelho, ids gerados no aparelho, `localStorage`, o Auth (F3-T05) e as participações v1 (F4-T01.a).
// Montada uma vez, na primeira vez que é pedida.
// `abrirSessaoDaConta` abre a sessão da conta logada na loja de hoje (raiz), e `sessaoDaContaAtual` a devolve para a
// fachada antiga (`firestoreService.js`). Na F4-T06, o `EmpresaLojaGate` passa a abrir e descartar a sessão.
import { criarComposicaoDoApp, type ComposicaoDaSessao, type ComposicaoDoApp } from './composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import {
  criarArmazenamentoDoNavegador,
  criarGeradorAleatorio,
  RELOGIO_DO_SISTEMA,
} from '@plataforma/infra/adaptadores';
import type { Autenticacao, ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { criarAutenticacaoFirebase } from '@plataforma/infra/auth/firebase';
import { auth, db } from '@plataforma/infra/firebase/cliente';
import { CONTEXTO_DA_RAIZ, criarFonteFirestore } from '@plataforma/infra/fonteDeDados';
import { PARTICIPACOES_V1 } from '@plataforma/infra/participacoes/v1';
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
    participacoes: PARTICIPACOES_V1,
  });
  return composicao;
}

/** O Auth do app (F3-T05): as telas antigas entram, saem e observam a conta por aqui. */
export const autenticacao = (): Autenticacao => composicaoDoApp().adaptadores.autenticacao;

let sessao: { readonly uid: string; readonly composicao: ComposicaoDaSessao } | null = null;

/** Abre (ou devolve, se já aberta) a sessão da conta na loja de hoje. Outra conta abre outra sessão. */
export async function abrirSessaoDaConta(conta: ContaLogada): Promise<ComposicaoDaSessao> {
  if (sessao?.uid === conta.uid) return sessao.composicao;
  const aberta = await composicaoDoApp().entrarNaLoja(conta, CONTEXTO_DA_RAIZ);
  if (!aberta.ok) throw aberta.erro;
  sessao = { uid: conta.uid, composicao: aberta.valor };
  return aberta.valor;
}

/** A sessão aberta da conta logada, para a fachada antiga. As telas só aparecem depois de abri-la. */
export function sessaoDaContaAtual(): ComposicaoDaSessao {
  const uid = autenticacao().contaAtual()?.uid;
  if (!sessao || sessao.uid !== uid) throw new Error('Sessão não aberta para a conta logada');
  return sessao.composicao;
}
