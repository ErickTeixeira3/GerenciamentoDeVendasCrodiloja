// Stores do estoque (F4-T01.c, F13-T01): os depósitos da loja (excluídos inclusive) e os saldos por depósito, como o
// domínio os vê. As telas que ainda recebem o formato de hoje leem as listas de `listasDaTelaV1.ts` (D-97).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { Deposito, SaldosPorDeposito } from '../dominio/deposito';

export const criarStoresDoEstoque = () => ({
  depositos: criarStoreDeColecao<readonly Deposito[]>([]),
  saldos: criarStoreDeColecao<SaldosPorDeposito>({}),
});
