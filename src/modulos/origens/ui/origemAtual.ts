// A origem atual (F4-T01.b; SHELL-04, SHELL-05; corrige o M15 da origem): guardada em `origens:{uid}:{e}:{l}:atual`,
// validada contra as origens da loja. Sem escolha, ou com uma origem que não existe mais, vale a 1ª em A-Z (a lista
// já vem em ordem); sem nenhuma origem, nenhuma.
import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { criarSelecaoValidada, type StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

export const ORIGEM_ATUAL = { area: 'origens', nome: 'atual' } as const;

export const criarOrigemAtual = (
  armazenamento: ArmazenamentoDaSessao,
  origens: StoreDeColecao<ListaDeTelaV1>,
): StoreDeSelecao =>
  criarSelecaoValidada(armazenamento, origens, { ...ORIGEM_ATUAL, substituto: (lista) => lista[0]?.id ?? '' });
