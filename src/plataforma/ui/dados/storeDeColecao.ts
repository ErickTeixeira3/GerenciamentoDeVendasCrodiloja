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
  /**
   * `true` na coleção que só é ouvida enquanto alguém a assina (F14-T04.b; AF-30, plano §10), como os saldos, que o PDV
   * não mostra: quem só a observa de passagem, como as contagens das abas, não a assina.
   */
  readonly sobDemanda: boolean;
  /**
   * Liga a fonte da coleção (o listener do repositório) e devolve o desligamento. Na coleção sob demanda, a fonte só
   * fica ligada enquanto há assinante: o 1º a liga, e a saída do último a desliga na volta do laço de eventos, para uma
   * tela que remonta não derrubá-la. Desligada, a store guarda o último valor.
   */
  ligar(fonte: () => () => void): () => void;
}

export function criarStoreDeColecao<T>(inicial: T, opcoes: { readonly sobDemanda?: boolean } = {}): StoreDeColecao<T> {
  const store = createStore<EstadoDaColecao<T>>()(() => ({ carregada: false, valor: inicial, erro: null }));
  const base = {
    receber: (valor: T) => store.setState({ carregada: true, valor, erro: null }),
    falhar: (erro: ErroApp) => store.setState({ erro }),
  };
  if (!opcoes.sobDemanda)
    return Object.assign(store, base, { sobDemanda: false, ligar: (fonte: () => () => void) => fonte() });

  const assinarNaStore = store.subscribe;
  let assinantes = 0;
  let fonte: (() => () => void) | null = null;
  let desligarFonte: (() => void) | null = null;
  let adiado: ReturnType<typeof setTimeout> | null = null;
  const cancelarAdiado = () => {
    if (adiado) clearTimeout(adiado);
    adiado = null;
  };
  const desligar = () => {
    cancelarAdiado();
    desligarFonte?.();
    desligarFonte = null;
  };
  const acender = () => {
    cancelarAdiado();
    if (fonte && !desligarFonte) desligarFonte = fonte();
  };
  const subscribe: StoreApi<EstadoDaColecao<T>>['subscribe'] = (ouvinte) => {
    const sair = assinarNaStore(ouvinte);
    assinantes += 1;
    acender();
    let saiu = false;
    return () => {
      if (saiu) return;
      saiu = true;
      sair();
      assinantes -= 1;
      if (assinantes === 0) adiado = setTimeout(desligar, 0);
    };
  };
  return Object.assign(store, base, {
    subscribe,
    sobDemanda: true,
    ligar(nova: () => () => void) {
      fonte = nova;
      if (assinantes > 0) acender();
      return () => {
        fonte = null;
        desligar();
      };
    },
  });
}

/**
 * O valor da coleção quando ela estiver carregada (F15-T05.e). Se a leitura falhar antes do 1º valor, rejeita com o
 * erro: quem parte dela não confunde "ainda não chegou" nem "não deu para ler" com a lista vazia.
 */
export function valorCarregado<T>(store: StoreDeColecao<T>): Promise<T> {
  return new Promise((resolver, rejeitar) => {
    let sair: (() => void) | null = null;
    const conferir = ({ carregada, valor, erro }: EstadoDaColecao<T>): boolean => {
      if (carregada) resolver(valor);
      else if (erro) rejeitar(erro);
      else return false;
      sair?.();
      return true;
    };
    if (!conferir(store.getState())) sair = store.subscribe(conferir);
  });
}

type Fontes = Readonly<Record<string, StoreDeColecao<unknown>>>;
type ValoresDas<F extends Fontes> = { readonly [K in keyof F]: F[K] extends StoreDeColecao<infer T> ? T : never };

/**
 * Uma coleção calculada de outras (F13-T01), como o listener que juntava coleções fazia: só fica carregada quando
 * todas as fontes estão, recalcula a cada valor novo de uma delas (o que limpa o erro) e repete o erro de uma fonte sem
 * apagar o último valor (M8). Vive tanto quanto as fontes, que são da sessão. Ela assina as fontes para sempre: sobre
 * uma coleção sob demanda, manteria o listener dela ligado.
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
