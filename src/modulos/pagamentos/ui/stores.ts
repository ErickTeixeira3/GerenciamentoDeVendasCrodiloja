// Stores de pagamentos (F4-T01.c): a configuração das formas de pagamento, no formato das telas antigas até a F5
// (um objeto; `{}` até chegar, como o `useState({})` de hoje).
import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

export type ConfigDeTelaV1 = Readonly<Record<string, unknown>>;

export const criarStoresDePagamentos = () => ({ formas: criarStoreDeColecao<ConfigDeTelaV1>({}) });
