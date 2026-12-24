// Stores de pagamentos (F4-T01.c, F13-T01): as formas gravadas da loja, como o domínio as vê (`null` enquanto a loja
// não tem o documento). A aba das formas (F13-T04) e o PDV (F13-T05) leem as entidades; o PDV monta a configuração da
// venda com o `configDePagamentosDasFormas`, sem o formato de tela v1.
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ConfiguracaoDasFormas } from '../dominio/configuracao';

export const criarStoresDePagamentos = () => ({ formas: criarStoreDeColecao<ConfiguracaoDasFormas | null>(null) });
