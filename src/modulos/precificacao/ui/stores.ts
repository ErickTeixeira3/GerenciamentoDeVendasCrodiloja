// Stores da precificação (F4-T01.c): regras de preço, no formato das telas antigas até a F5.
import { criarStoreDeListaV1 } from '@plataforma/ui/dados/storeDeColecao';

export const criarStoresDaPrecificacao = () => ({ regras: criarStoreDeListaV1() });
