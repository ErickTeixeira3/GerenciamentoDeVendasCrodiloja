// Stores das promoções (F4-T01.c, F13-T01): as promoções, excluídas inclusive, como o domínio as vê. As telas que ainda
// recebem o formato de hoje leem a lista de `listasDaTelaV1.ts` (D-97).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { PromocaoCadastrada } from '../dominio/promocao';

export const criarStoresDePromocoes = () => ({ promocoes: criarStoreDeColecao<readonly PromocaoCadastrada[]>([]) });
