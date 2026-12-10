// Store de uma coleção lida (F4-T01.c; plano §4.4, "Observer com store e seletores"). Um listener por coleção para o
// app todo: a raiz de composição da sessão liga o listener do repositório a `receber` e `falhar`, e os componentes
// leem por seletores. Um erro não apaga os dados já entregues (M8): a store guarda o erro ao lado do último valor.
// Store *vanilla* do Zustand, criada com a sessão e descartada com ela.
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ErroApp } from '../../dominio/erros';

export interface EstadoDaColecao<T> {
  /** `false` até o 1º valor chegar: a lista vazia de quem ainda carrega não é a lista vazia de verdade. */
  readonly carregada: boolean;
  readonly valor: T;
  /** O último erro do listener; o valor continua o último recebido. Um valor novo limpa o erro. */
  readonly erro: ErroApp | null;
}

export interface StoreDeColecao<T> extends StoreApi<EstadoDaColecao<T>> {
  receber(valor: T): void;
  falhar(erro: ErroApp): void;
}

export function criarStoreDeColecao<T>(inicial: T): StoreDeColecao<T> {
  const store = createStore<EstadoDaColecao<T>>()(() => ({ carregada: false, valor: inicial, erro: null }));
  return Object.assign(store, {
    receber: (valor: T) => store.setState({ carregada: true, valor, erro: null }),
    falhar: (erro: ErroApp) => store.setState({ erro }),
  });
}

/** O formato que as telas antigas recebem hoje (até a F5-T08), igual ao `ObjetoDaTelaV1` da infra. */
export type ObjetoDeTelaV1 = Readonly<Record<string, unknown>> & { readonly id: string };
export type ListaDeTelaV1 = readonly ObjetoDeTelaV1[];

/** Uma coleção no formato das telas antigas: começa vazia, como os `useState([])` de hoje. */
export const criarStoreDeListaV1 = (): StoreDeColecao<ListaDeTelaV1> => criarStoreDeColecao<ListaDeTelaV1>([]);
