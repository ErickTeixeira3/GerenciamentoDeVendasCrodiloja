// Stores do catálogo (F4-T01.c): categorias, coleções e produtos, no formato das telas antigas até a F5. Os seletores
// (mapas e listas ordenadas) entram aqui com as telas novas (F5-T05).
import { criarStoreDeListaV1 } from '@plataforma/ui/dados/storeDeColecao';

export const criarStoresDoCatalogo = () => ({
  categorias: criarStoreDeListaV1(),
  colecoes: criarStoreDeListaV1(),
  produtos: criarStoreDeListaV1(),
});
