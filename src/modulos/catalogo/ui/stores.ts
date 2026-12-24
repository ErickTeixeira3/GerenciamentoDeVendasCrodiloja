// Stores do catálogo (F4-T01.c, F13-T01): categorias, coleções e produtos como as entidades do domínio, excluídos
// inclusive, que as telas leem (desde a F13-T06, todas: as listas no formato de hoje, `listasDaTelaV1.ts`, saíram).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, Produto } from '../dominio/entidades';

export const criarStoresDoCatalogo = () => ({
  categorias: criarStoreDeColecao<readonly ClassificacaoDoCatalogo[]>([]),
  colecoes: criarStoreDeColecao<readonly ClassificacaoDoCatalogo[]>([]),
  produtos: criarStoreDeColecao<readonly Produto[]>([]),
});
