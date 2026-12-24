// Stores das origens (F4-T01.c, F13-T01): a lista, excluídas inclusive, como o domínio a vê e como as telas a leem
// (desde a F13-T06, também o histórico; a lista no formato de hoje saiu). A origem atual fica em `origemAtual.ts`.
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { Origem } from '../dominio/origem';

export const criarStoresDasOrigens = () => ({ origens: criarStoreDeColecao<readonly Origem[]>([]) });
