// O depósito escolhido na tela de estoque (F4-T01.b; EST-01, EST-07; corrige o M15 do depósito): guardado em
// `estoque:{uid}:{e}:{l}:depositoSelecionado`, validado contra os depósitos. "all" (todos) sempre vale e é o
// substituto de um depósito que não existe mais (antes, os ajustes iam para uma chave fantasma).
import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { criarSelecaoValidada, type StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

export const DEPOSITO_SELECIONADO = { area: 'estoque', nome: 'depositoSelecionado' } as const;
export const TODOS_OS_DEPOSITOS = 'all';

export const criarDepositoSelecionado = (
  armazenamento: ArmazenamentoDaSessao,
  depositos: StoreDeColecao<ListaDeTelaV1>,
): StoreDeSelecao =>
  criarSelecaoValidada(armazenamento, depositos, {
    ...DEPOSITO_SELECIONADO,
    inicial: TODOS_OS_DEPOSITOS,
    semprevalido: (id) => id === TODOS_OS_DEPOSITOS,
    substituto: () => TODOS_OS_DEPOSITOS,
  });
