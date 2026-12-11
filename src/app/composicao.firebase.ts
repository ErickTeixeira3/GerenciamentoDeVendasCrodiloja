// Adaptadores do navegador para a raiz de composição do app (F3-T09; D-72): Firestore com cache persistente,
// relógio do aparelho, ids gerados no aparelho, `localStorage`, o Auth (F3-T05) e as participações v1 (F4-T01.a).
// Montada na primeira vez que é pedida. Desde a F4-T06.a, o `EmpresaLojaGate` abre e descarta a sessão
// (`entrarNaLoja`), e a fachada antiga a recebe por `sessaoAtiva.ts`.
// Desde a F4-T06.b, o Firestore pode ser descartado: quando entra uma conta diferente da última do aparelho, o cache é
// apagado e a composição é montada de novo, com uma instância nova (`prepararConta`). O Auth e o `localStorage` são os
// mesmos durante toda a vida da página.
import { criarComposicaoDoApp, type ComposicaoDoApp } from './composicao';
import { PRAZO_DOS_ENVIOS_MS, prepararContaNoAparelho } from '@plataforma/aplicacao/aparelho';
import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { VERSAO_GRAVADA } from '@plataforma/config/versao';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import {
  criarArmazenamentoDoNavegador,
  criarGeradorAleatorio,
  RELOGIO_DO_SISTEMA,
} from '@plataforma/infra/adaptadores';
import { criarAutenticacaoFirebase } from '@plataforma/infra/auth/firebase';
import { criarCacheDoFirestore } from '@plataforma/infra/firebase/cacheDoAparelho';
import { auth, criarFirestore } from '@plataforma/infra/firebase/cliente';
import { criarFonteFirestore } from '@plataforma/infra/fonteDeDados';
import { PARTICIPACOES_V1 } from '@plataforma/infra/participacoes/v1';

type Firestore = ReturnType<typeof criarFirestore>;

const armazenamento = criarArmazenamentoDoNavegador();
let autenticacaoDoApp: Autenticacao | null = null;
let db: Firestore | null = null;
let composicao: ComposicaoDoApp | null = null;

const firestore = (): Firestore => (db ??= criarFirestore());

const cache = criarCacheDoFirestore({
  atual: firestore,
  recriar: () => {
    db = null;
    composicao = null;
  },
});

export function composicaoDoApp(): ComposicaoDoApp {
  composicao ??= criarComposicaoDoApp({
    criarFonteDeDados: (colecoes) => criarFonteFirestore(firestore(), colecoes),
    relogio: RELOGIO_DO_SISTEMA,
    geradorDeId: criarGeradorAleatorio(),
    armazenamento,
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: autenticacao(),
    appVersao: VERSAO_GRAVADA,
    participacoes: PARTICIPACOES_V1,
  });
  return composicao;
}

/** O Auth do app (F3-T05): as telas antigas entram, saem e observam a conta por aqui. */
export const autenticacao = (): Autenticacao => (autenticacaoDoApp ??= criarAutenticacaoFirebase(auth));

/**
 * Antes de carregar dados da conta que entrou (F4-T06.b): se o aparelho tinha outra conta, apaga o cache e as chaves
 * dela, e a composição passa a usar um Firestore novo. Erro `aparelho.cacheEmUso`: outra aba ainda usa o cache.
 */
export const prepararConta = (uid: string): Promise<Result<boolean>> =>
  prepararContaNoAparelho(armazenamento, cache, uid);

/**
 * Sai da conta só sem envios pendentes (F4-T06.b; plano §4.6, passo 5): o cache da próxima conta seria apagado com
 * eles. Erro `aparelho.enviosPendentes`: sem rede, há vendas ou alterações que ainda não subiram.
 */
export async function sairDaConta(): Promise<Result<void>> {
  if (db && !(await cache.esperarEnvios(PRAZO_DOS_ENVIOS_MS))) return falha(erroApp('aparelho.enviosPendentes'));
  await autenticacao().sair();
  return sucesso(undefined);
}
