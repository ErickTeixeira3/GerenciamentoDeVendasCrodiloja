// Stores das promoções (F4-T01.c), no formato das telas antigas até a F5.
import { criarStoreDeListaV1 } from '@plataforma/ui/dados/storeDeColecao';

export const criarStoresDePromocoes = () => ({ promocoes: criarStoreDeListaV1() });
