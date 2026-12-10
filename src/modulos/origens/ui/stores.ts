// Stores das origens (F4-T01.c): a lista, no formato das telas antigas até a F5. A origem atual entra na F4-T01.b.
import { criarStoreDeListaV1 } from '@plataforma/ui/dados/storeDeColecao';

export const criarStoresDasOrigens = () => ({ origens: criarStoreDeListaV1() });
