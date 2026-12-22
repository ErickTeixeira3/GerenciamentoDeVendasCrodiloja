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

type Fontes = Readonly<Record<string, StoreDeColecao<unknown>>>;
type ValoresDas<F extends Fontes> = { readonly [K in keyof F]: F[K] extends StoreDeColecao<infer T> ? T : never };

/**
 * Uma coleção calculada de outras (F13-T01), como o listener que juntava coleções fazia: só fica carregada quando
 * todas as fontes estão, recalcula a cada valor novo de uma delas (o que limpa o erro) e repete o erro de uma fonte sem
 * apagar o último valor (M8). Vive tanto quanto as fontes, que são da sessão.
 */
export function criarVistaDeColecoes<F extends Fontes, V>(
  fontes: F,
  inicial: V,
  calcular: (valores: ValoresDas<F>) => V,
): StoreDeColecao<V> {
  const vista = criarStoreDeColecao<V>(inicial);
  const chaves = Object.keys(fontes);
  const recalcular = () => {
    const estados = chaves.map((k) => fontes[k]!.getState());
    if (!estados.every((e) => e.carregada)) return;
    vista.receber(calcular(Object.fromEntries(chaves.map((k, i) => [k, estados[i]!.valor])) as ValoresDas<F>));
  };
  for (const k of chaves) {
    fontes[k]!.subscribe((estado, antes) => {
      if (estado.valor !== antes.valor || estado.carregada !== antes.carregada) recalcular();
      if (estado.erro && estado.erro !== antes.erro) vista.falhar(estado.erro);
    });
  }
  recalcular();
  const erro = chaves.map((k) => fontes[k]!.getState().erro).find((e) => e !== null);
  if (erro) vista.falhar(erro);
  return vista;
}

/** O formato que as telas de hoje recebem (D-84; até a F13-T07), igual ao `ObjetoDaTelaV1` da infra. */
export type ObjetoDeTelaV1 = Readonly<Record<string, unknown>> & { readonly id: string };
export type ListaDeTelaV1 = readonly ObjetoDeTelaV1[];

/** Uma coleção no formato das telas de hoje: começa vazia, como os `useState([])` de antes. */
export const criarStoreDeListaV1 = (): StoreDeColecao<ListaDeTelaV1> => criarStoreDeColecao<ListaDeTelaV1>([]);
