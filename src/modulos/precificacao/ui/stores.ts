// Stores da precificação (F4-T01.c, F13-T01): as regras de preço, excluídas inclusive, como o domínio as vê. O PDV e o
// histórico, que ainda recebem o formato de hoje, leem a lista de `listasDaTelaV1.ts` (D-97; até a F13-T06).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { RegraCadastrada } from '../dominio/regra';

export const criarStoresDaPrecificacao = () => ({ regras: criarStoreDeColecao<readonly RegraCadastrada[]>([]) });
