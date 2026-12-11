// Adaptadores do navegador para a raiz de composição do app (F3-T09; D-72): Firestore com cache persistente,
// relógio do aparelho, ids gerados no aparelho, `localStorage`, o Auth (F3-T05) e as participações v1 (F4-T01.a).
// Montada uma vez, na primeira vez que é pedida. Desde a F4-T06.a, o `EmpresaLojaGate` abre e descarta a sessão
// (`entrarNaLoja`), e a fachada antiga a recebe por `sessaoAtiva.ts`.
import { criarComposicaoDoApp, type ComposicaoDoApp } from './composicao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import {
  criarArmazenamentoDoNavegador,
  criarGeradorAleatorio,
  RELOGIO_DO_SISTEMA,
} from '@plataforma/infra/adaptadores';
import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
import { criarAutenticacaoFirebase } from '@plataforma/infra/auth/firebase';
import { auth, db } from '@plataforma/infra/firebase/cliente';
import { criarFonteFirestore } from '@plataforma/infra/fonteDeDados';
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
