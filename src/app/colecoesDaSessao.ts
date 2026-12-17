// As coleções da sessão (F4-T01.c; D-72; plano §4.4): uma store por coleção, criada com a sessão, e um listener por
// coleção para o app todo, ligado pelo shell e cancelado na troca de sessão. Até a F5, as stores recebem o formato das
// telas antigas (`ouvirParaTelaV1`). Erro de listener (M8): o aviso no console, como antes, e quem ligou recebe o
// erro original do Firebase (o shell mostra o aviso fixo); a store guarda o erro sem apagar o que já tinha.
import { useCallback, useRef, useSyncExternalStore } from 'react';

import { criarStoresDoCatalogo } from '@modulos/catalogo/publico/ui';
import { criarDepositoSelecionado, criarStoresDoEstoque, DEPOSITO_SELECIONADO } from '@modulos/estoque/publico/ui';
import { criarOrigemAtual, criarStoresDasOrigens, ORIGEM_ATUAL } from '@modulos/origens/publico/ui';
import { criarStoresDePagamentos } from '@modulos/pagamentos/publico/ui';
import { criarStoresDaPrecificacao } from '@modulos/precificacao/publico/ui';
import { criarStoresDePromocoes } from '@modulos/promocoes/publico/ui';
import {
  migrarChaveAntiga,
  type ArmazenamentoDaSessao,
  type ArmazenamentoLocal,
} from '@plataforma/aplicacao/armazenamentoLocal';
import type { ContextoDaSessao } from '@plataforma/aplicacao/portas';
import type { ErroApp } from '@plataforma/dominio/erros';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

export const criarColecoesDaSessao = () => ({
  ...criarStoresDoCatalogo(),
  ...criarStoresDasOrigens(),
  ...criarStoresDoEstoque(),
  ...criarStoresDaPrecificacao(),
  ...criarStoresDePromocoes(),
  ...criarStoresDePagamentos(),
});

export type ColecoesDaSessao = ReturnType<typeof criarColecoesDaSessao>;

/** Avisa o shell da falha de um listener: o nome da coleção e o erro original (com o `code` do Firebase). */
export type AvisarFalhaDeLeitura = (rotulo: string, erro: unknown) => void;

type Ouvir<T> = (aoMudar: (valor: T) => void, aoFalhar: (erro: ErroApp) => void) => () => void;
type ValorDa<S> = S extends StoreDeColecao<infer T> ? T : never;

/** Os repositórios que alimentam as stores, com os mesmos nomes (a parte de `Repositorios` que interessa aqui). */
export type FontesDasColecoes = {
  readonly [K in keyof ColecoesDaSessao]: { readonly ouvirParaTelaV1: Ouvir<ValorDa<ColecoesDaSessao[K]>> };
};

/** O rótulo do console (o de antes, da fachada) e o do aviso na tela (o do App.jsx). */
const ROTULOS: Readonly<Record<keyof ColecoesDaSessao, readonly [string, string]>> = {
  categorias: ['Categorias', 'Categorias'],
  colecoes: ['Coleções', 'Coleções'],
  origens: ['Origens', 'Origens'],
  depositos: ['Depósitos', 'Depósitos'],
  produtos: ['Produtos', 'Produtos'],
  regras: ['Regras de Preço', 'Regras de Preço'],
  promocoes: ['Promoções', 'Promoções'],
  formas: ['descontos de formas de pagamento', 'Formas de Pagamento'],
};

/** Liga um listener por coleção às stores; devolve o cancelamento de todos. */
export function ligarColecoes(
  stores: ColecoesDaSessao,
  fontes: FontesDasColecoes,
  avisar: AvisarFalhaDeLeitura,
): () => void {
  const cancelar = (Object.keys(ROTULOS) as (keyof ColecoesDaSessao)[]).map((nome) => {
    const store = stores[nome] as StoreDeColecao<unknown>;
    const [noConsole, naTela] = ROTULOS[nome];
    const ouvir = fontes[nome].ouvirParaTelaV1 as Ouvir<unknown>;
    return ouvir(
      (valor) => store.receber(valor),
      (erro) => {
        const original = erro.causa ?? erro;
        console.error(`Erro ao escutar ${noConsole}:`, original);
        store.falhar(erro);
        avisar(naTela, original);
      },
    );
  });
  return () => cancelar.forEach((c) => c());
}

/** As chaves antigas do aparelho (sem conta, empresa e loja) e para onde vão, uma vez só (F4-T01.b). */
const CHAVES_ANTIGAS = [
  ['crodiloja_event_id', ORIGEM_ATUAL],
  ['crodiloja_selected_deposit', DEPOSITO_SELECIONADO],
] as const;

/**
 * As seleções da sessão, validadas contra as listas (F4-T01.b; M15): a origem atual e o depósito da tela de estoque.
 * Antes, passa as chaves antigas do aparelho para as da sessão.
 */
export function criarSelecoesDaSessao(
  base: ArmazenamentoLocal,
  contexto: ContextoDaSessao,
  armazenamento: ArmazenamentoDaSessao,
  colecoes: ColecoesDaSessao,
) {
  for (const [antiga, destino] of CHAVES_ANTIGAS) migrarChaveAntiga(base, antiga, contexto, destino);
  return {
    origemAtual: criarOrigemAtual(armazenamento, colecoes.origens),
    depositoSelecionado: criarDepositoSelecionado(armazenamento, colecoes.depositos),
  };
}

export type SelecoesDaSessao = ReturnType<typeof criarSelecoesDaSessao>;

/**
 * Só os tamanhos das listas de `ColecoesDaSessao` (F9-T06): evita re-renderizar o `AppShell` quando muda
 * um item dentro de uma coleção cuja contagem das abas continua a mesma.
 */
export function useContagensDasColecoes(stores: ColecoesDaSessao): Readonly<Record<string, number>> {
  const ultimo = useRef<Readonly<Record<string, number>>>({});
  const assinar = useCallback(
    (avisar: () => void) => {
      const cancelar = Object.values(stores).map((s) => s.subscribe(avisar));
      return () => cancelar.forEach((c) => c());
    },
    [stores],
  );
  const ler = useCallback((): Readonly<Record<string, number>> => {
    const proximo: Record<string, number> = {};
    let mudou = false;
    for (const [chave, store] of Object.entries(stores)) {
      const valor: unknown = store.getState().valor;
      if (Array.isArray(valor)) {
        proximo[chave] = valor.length;
        if (ultimo.current[chave] !== valor.length) mudou = true;
      } else if (chave in ultimo.current) {
        mudou = true;
      }
    }
    if (!mudou && Object.keys(proximo).length === Object.keys(ultimo.current).length) {
      return ultimo.current;
    }
    ultimo.current = proximo;
    return proximo;
  }, [stores]);
  return useSyncExternalStore(assinar, ler);
}
