// A origem atual (F4-T01.b; SHELL-04, SHELL-05; corrige o M15 da origem): guardada em `origens:{uid}:{e}:{l}:atual`,
// validada contra as origens ativas da loja, em A-Z. Sem escolha, ou com uma origem que não existe mais, vale a 1ª em
// A-Z; sem nenhuma origem, nenhuma. Desde a F13-T04, valida contra as entidades da sessão (`origensEmOrdem`), e não
// contra a lista da tela.
import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { criarSelecaoValidada, type StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import { criarVistaDeColecoes, type StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { origensEmOrdem, type Origem } from '../dominio/origem';

export const ORIGEM_ATUAL = { area: 'origens', nome: 'atual' } as const;

export function criarOrigemAtual(
  armazenamento: ArmazenamentoDaSessao,
  origens: StoreDeColecao<readonly Origem[]>,
): StoreDeSelecao {
  const ativas = criarVistaDeColecoes({ origens }, [] as readonly Origem[], (v) => origensEmOrdem(v.origens));
  return criarSelecaoValidada(armazenamento, ativas, { ...ORIGEM_ATUAL, substituto: (lista) => lista[0]?.id ?? '' });
}
