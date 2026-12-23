// Stores das origens (F4-T01.c, F13-T01): a lista, excluídas inclusive, como o domínio a vê. O PDV e o histórico,
// que ainda recebem o formato de hoje, leem a lista de `listasDaTelaV1.ts` (D-97; até a F13-T06). A origem atual fica em `origemAtual.ts`.
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { Origem } from '../dominio/origem';

export const criarStoresDasOrigens = () => ({ origens: criarStoreDeColecao<readonly Origem[]>([]) });
