// Stores do estoque (F4-T01.c, F13-T01): os depósitos da loja (excluídos inclusive) e os saldos por depósito, como o
// domínio os vê, e como as telas os leem (desde a F13-T06, sem as listas no formato de hoje, `listasDaTelaV1.ts`).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { Deposito, SaldosPorDeposito } from '../dominio/deposito';

export const criarStoresDoEstoque = () => ({
  depositos: criarStoreDeColecao<readonly Deposito[]>([]),
  saldos: criarStoreDeColecao<SaldosPorDeposito>({}),
});
