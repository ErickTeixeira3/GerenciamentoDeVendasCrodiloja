// Stores do catálogo (F4-T01.c, F13-T01): categorias, coleções e produtos como as entidades do domínio, excluídos
// inclusive. As telas que ainda recebem o formato de hoje leem as listas de `listasDaTelaV1.ts` (D-97).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, Produto } from '../dominio/entidades';

export const criarStoresDoCatalogo = () => ({
  categorias: criarStoreDeColecao<readonly ClassificacaoDoCatalogo[]>([]),
  colecoes: criarStoreDeColecao<readonly ClassificacaoDoCatalogo[]>([]),
  produtos: criarStoreDeColecao<readonly Produto[]>([]),
});
