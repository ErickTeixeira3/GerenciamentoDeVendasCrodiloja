// Stores de pagamentos (F4-T01.c, F13-T01): as formas gravadas da loja, como o domínio as vê (`null` enquanto a loja
// não tem o documento). A aba das formas lê as entidades (F13-T04); o PDV, que ainda recebe o
// formato de hoje (um objeto; `{}` até chegar, como o `useState({})` de antes), lê a configuração de
// `listasDaTelaV1.ts` (D-97; até a F13-T05).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ConfiguracaoDasFormas } from '../dominio/configuracao';

/** A configuração no formato que o PDV lê hoje (`{ forma: { taxa, desconto } }`), até a F13-T05. */
export type ConfigDeTelaV1 = Readonly<Record<string, unknown>>;

export const criarStoresDePagamentos = () => ({ formas: criarStoreDeColecao<ConfiguracaoDasFormas | null>(null) });
