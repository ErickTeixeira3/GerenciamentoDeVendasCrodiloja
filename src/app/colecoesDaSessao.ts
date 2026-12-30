// As coleções da sessão (F4-T01.c, F13-T01; D-72, D-97; plano §4.4): uma store por coleção, criada com a sessão, e um
// listener por coleção para o app todo, ligado pelo shell e cancelado na troca de sessão. As stores guardam as
// entidades do domínio (o `ouvir` tipado de cada repositório), que as telas leem (desde a F13-T06, todas; até lá, as
// que ainda recebiam o formato de tela o calculavam num conversor do `app/`, que saiu). Erro de listener (M8): o aviso no
// console, como antes, e quem ligou recebe o erro original do Firebase (o shell mostra o aviso fixo); a store guarda o
// erro sem apagar o que já tinha.
import { useCallback, useRef, useSyncExternalStore } from 'react';

import { criarStoresDoCatalogo } from '@modulos/catalogo/publico/ui';
import type { Deposito } from '@modulos/estoque/publico/dominio';
import { criarDepositoSelecionado, criarStoresDoEstoque, DEPOSITO_SELECIONADO } from '@modulos/estoque/publico/ui';
import type { Origem } from '@modulos/origens/publico/dominio';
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
import { t } from '@plataforma/i18n/t';
import type { EstadoDaLeitura } from '@plataforma/infra/leitura';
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

type Ouvir<T> = (aoMudar: (estado: EstadoDaLeitura<T>) => void) => () => void;
type ValorDa<S> = S extends StoreDeColecao<infer T> ? T : never;

/** Os repositórios que alimentam as stores, com os mesmos nomes (a parte de `Repositorios` que interessa aqui). */
export type FontesDasColecoes = {
  readonly [K in keyof ColecoesDaSessao]: { readonly ouvir: Ouvir<ValorDa<ColecoesDaSessao[K]>> };
};

/** O rótulo do console (o de antes, da fachada) e a chave do nome no aviso da tela (`shell.colecao.*`). */
const ROTULOS: Readonly<Record<keyof ColecoesDaSessao, readonly [string, string]>> = {
  categorias: ['Categorias', 'categorias'],
  colecoes: ['Coleções', 'colecoes'],
  origens: ['Origens', 'origens'],
  depositos: ['Depósitos', 'depositos'],
  produtos: ['Produtos', 'produtos'],
  // Os saldos vinham com os produtos (F13-T01): o aviso na tela continua o dos produtos.
  saldos: ['Estoques', 'produtos'],
  regras: ['Regras de Preço', 'regras'],
  promocoes: ['Promoções', 'promocoes'],
  formas: ['descontos de formas de pagamento', 'formas'],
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
    const ouvir = fontes[nome].ouvir as Ouvir<unknown>;
    // A store sob demanda (os saldos, F14-T04.b) só liga o listener enquanto alguém a assina.
    return store.ligar(() =>
      ouvir((estado) => {
        if (estado.situacao === 'pronto') store.receber(estado.valor);
        if (estado.situacao !== 'erro') return;
        const original = estado.erro.causa ?? estado.erro;
        console.error(`Erro ao escutar ${noConsole}:`, original);
        store.falhar(estado.erro);
        avisar(t(`shell.colecao.${naTela}`), original);
      }),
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
 * As seleções da sessão, validadas contra as listas (F4-T01.b; M15): a origem atual e o depósito da tela de estoque
 * (contra as origens e os depósitos da sessão, as entidades, desde a F13-T04 e a F13-T03). Antes, passa as chaves antigas do aparelho para as da
 * sessão.
 */
export function criarSelecoesDaSessao(
  base: ArmazenamentoLocal,
  contexto: ContextoDaSessao,
  armazenamento: ArmazenamentoDaSessao,
  listas: {
    readonly origens: StoreDeColecao<readonly Origem[]>;
    readonly depositos: StoreDeColecao<readonly Deposito[]>;
  },
) {
  for (const [antiga, destino] of CHAVES_ANTIGAS) migrarChaveAntiga(base, antiga, contexto, destino);
  return {
    origemAtual: criarOrigemAtual(armazenamento, listas.origens),
    depositoSelecionado: criarDepositoSelecionado(armazenamento, listas.depositos),
  };
}

/**
 * Só os tamanhos das listas (F9-T06): evita re-renderizar o `AppShell` quando muda um item dentro de uma coleção cuja
 * contagem das abas continua a mesma. Desde a F13-T05, conta as entidades da sessão sem as excluídas (o mesmo número
 * das listas da tela, que já as tiravam); um valor que não é lista (as formas, os saldos) não tem contagem. Não assina
 * as coleções sob demanda (F14-T04.b): assinar os saldos aqui ligaria o listener deles em todas as telas.
 */
export function useContagensDasColecoes(
  stores: Readonly<Record<string, StoreDeColecao<unknown>>>,
): Readonly<Record<string, number>> {
  const ultimo = useRef<Readonly<Record<string, number>>>({});
  const assinar = useCallback(
    (avisar: () => void) => {
      const cancelar = Object.values(stores)
        .filter((s) => !s.sobDemanda)
        .map((s) => s.subscribe(avisar));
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
        const tamanho = (valor as readonly { readonly excluido?: unknown }[]).filter((item) => !item.excluido).length;
        proximo[chave] = tamanho;
        if (ultimo.current[chave] !== tamanho) mudou = true;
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
