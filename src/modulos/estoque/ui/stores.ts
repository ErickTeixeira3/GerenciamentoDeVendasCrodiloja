// Stores do estoque (F4-T01.c): depósitos, no formato das telas antigas até a F5.
import { criarStoreDeListaV1 } from '@plataforma/ui/dados/storeDeColecao';

export const criarStoresDoEstoque = () => ({ depositos: criarStoreDeListaV1() });
