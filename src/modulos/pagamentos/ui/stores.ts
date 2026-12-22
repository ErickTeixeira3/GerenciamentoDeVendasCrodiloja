// Stores de pagamentos (F4-T01.c, F13-T01): as formas gravadas da loja, como o domínio as vê (`null` enquanto a loja
// não tem o documento). As telas que ainda recebem o formato de hoje (um objeto; `{}` até chegar, como o
// `useState({})` de antes) leem a configuração de `listasDaTelaV1.ts` (D-97).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ConfiguracaoDasFormas } from '../dominio/configuracao';

/** A configuração no formato que a aba das formas edita hoje (`{ forma: { taxa, desconto } }`). */
export type ConfigDeTelaV1 = Readonly<Record<string, unknown>>;

export const criarStoresDePagamentos = () => ({ formas: criarStoreDeColecao<ConfiguracaoDasFormas | null>(null) });
