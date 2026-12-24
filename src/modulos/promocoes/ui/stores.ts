// Stores das promoções (F4-T01.c, F13-T01): as promoções, excluídas inclusive, como o domínio as vê. A aba (F13-T04) e o
// PDV (F13-T05) leem as entidades; o PDV monta as da venda com o `promocoesDaVenda`, sem o formato de tela v1.
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { PromocaoCadastrada } from '../dominio/promocao';

export const criarStoresDePromocoes = () => ({ promocoes: criarStoreDeColecao<readonly PromocaoCadastrada[]>([]) });
