// Stores da precificação (F4-T01.c, F13-T01): as regras de preço, excluídas inclusive, como o domínio as vê e como as
// telas as leem (a lista no formato de hoje saiu na F13-T06; o histórico não lê as regras).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { RegraCadastrada } from '../dominio/regra';

export const criarStoresDaPrecificacao = () => ({ regras: criarStoreDeColecao<readonly RegraCadastrada[]>([]) });
