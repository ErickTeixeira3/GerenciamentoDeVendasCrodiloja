// Stores de vendas (F4-T01.c): o histórico, no formato das telas antigas até a F5. O carrinho entra na F4-T01.d.
import { criarStoreDeListaV1 } from '@plataforma/ui/dados/storeDeColecao';

export const criarStoresDeVendas = () => ({ vendas: criarStoreDeListaV1() });
