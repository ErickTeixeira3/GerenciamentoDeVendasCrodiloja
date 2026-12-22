// Adaptadores do navegador para a raiz de composição v2 do app (F3-T09, F6-T02.f; D-72): Firestore com cache
// persistente no layout `empresas`, relógio do aparelho, ids gerados no aparelho, `localStorage`, o Auth (F3-T05) e
// as participações v2 (lendo `Membros` e a claim `plataformaAdmin`). Montada na primeira vez que é pedida.
import { autenticacao } from './autenticacao.firebase';
import { criarComposicaoDoApp, type ComposicaoDoApp } from './composicao';
import { PRAZO_DOS_ENVIOS_MS, prepararContaNoAparelho } from '@plataforma/aplicacao/aparelho';
import { VERSAO_GRAVADA } from '@plataforma/config/versao';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import {
  criarArmazenamentoDoNavegador,
  criarGeradorAleatorio,
  RELOGIO_DO_SISTEMA,
} from '@plataforma/infra/adaptadores';
import { criarCacheDoFirestore } from '@plataforma/infra/firebase/cacheDoAparelho';
import { criarFirestore } from '@plataforma/infra/firebase/clienteFirestore';
import { criarFonteFirestore } from '@plataforma/infra/fonteDeDados';

type Firestore = ReturnType<typeof criarFirestore>;

const armazenamento = criarArmazenamentoDoNavegador();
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
    autenticacao: autenticacao(),
    appVersao: VERSAO_GRAVADA,
    aparelho: cache,
  });
  return composicao;
}

/** A preparação em curso, para a mesma conta não limpar o cache duas vezes ao mesmo tempo (F12-T05). */
let preparando: { readonly uid: string; readonly resultado: Promise<Result<boolean>> } | null = null;

/**
 * Antes de carregar dados da conta que entrou (F4-T06.b): se o aparelho tinha outra conta, apaga o cache e as chaves
 * dela, e a composição passa a usar um Firestore novo. Erro `aparelho.cacheEmUso`: outra aba ainda usa o cache.
 * Desde a F12-T05, a tela de convite também prepara a conta que entra por ela, logo depois do login e ao mesmo tempo
 * que a leitura do convite: a segunda chamada para a mesma conta espera a primeira.
 */
export function prepararConta(uid: string): Promise<Result<boolean>> {
  if (preparando?.uid === uid) return preparando.resultado;
  const atual = { uid, resultado: prepararContaNoAparelho(armazenamento, cache, uid) };
  preparando = atual;
  const fim = () => {
    if (preparando === atual) preparando = null;
  };
  void atual.resultado.then(fim, fim);
  return atual.resultado;
}

/**
 * Sai da conta só sem envios pendentes (F4-T06.b; plano §4.6, passo 5): o cache da próxima conta seria apagado com
 * eles. Erro `aparelho.enviosPendentes`: sem rede, há vendas ou alterações que ainda não subiram.
 */
export async function sairDaConta(): Promise<Result<void>> {
  if (db && !(await cache.esperarEnvios(PRAZO_DOS_ENVIOS_MS))) return falha(erroApp('aparelho.enviosPendentes'));
  await autenticacao().sair();
  return sucesso(undefined);
}
