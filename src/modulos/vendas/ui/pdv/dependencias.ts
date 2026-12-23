// O que a tela do PDV recebe da sessão (F5-T03.b2; D-72; plano §4.8): as listas das coleções, a origem escolhida, o
// rascunho do carrinho e o caso de uso que registra a venda. A raiz de composição (`app/`) monta o valor e o dá pelo
// `ProvedorDoPdv`; a tela (`TelaDoPdv`, sem props) o lê com `useDependenciasDoPdv`. Sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Deposito } from '@modulos/estoque/publico/dominio';
import type { ErroApp } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { FonteDeRankingDeCategorias } from '../../aplicacao/relatoriosPortas';
import type { StoreDoCarrinho } from '../carrinho';
import type { StoreDeVendasPendentes } from '../vendasPendentes';
import type { RegistrarVenda } from './useFinalizarVenda';

/** As listas como as telas antigas as recebem (D-82), até a F6-T02 (um `type`, para servir ao `useValores`). */
export type ListasDoPdv = {
  readonly produtos: StoreDeColecao<ListaDeTelaV1>;
  readonly categorias: StoreDeColecao<ListaDeTelaV1>;
  readonly origens: StoreDeColecao<ListaDeTelaV1>;
  /** Os depósitos da loja, excluídos inclusive (as entidades do estoque, F13-T03). */
  readonly depositos: StoreDeColecao<readonly Deposito[]>;
  readonly regras: StoreDeColecao<ListaDeTelaV1>;
  readonly promocoes: StoreDeColecao<ListaDeTelaV1>;
  readonly vendas?: StoreDeColecao<ListaDeTelaV1>;
  /** A configuração das formas de pagamento (um objeto). */
  readonly formas: StoreDeColecao<Readonly<Record<string, unknown>>>;
};

export interface DependenciasDoPdv {
  readonly listas: ListasDoPdv;
  /** O id da origem escolhida no topo (validado contra a lista pela sessão). */
  readonly origemAtual: StoreDeColecao<string>;
  readonly carrinho: StoreDoCarrinho;
  readonly registrar: RegistrarVenda;
  /** Ranking de vendas por categoria dos últimos 6 meses via `Resumos` (F9-T03). */
  readonly rankingCategorias?: FonteDeRankingDeCategorias;
  /** Foto completa sob demanda (D-21), quando `temFoto` está ativo. */
  readonly lerFoto?: (produtoId: string) => Promise<string | null>;
  /** Fila de vendas pendentes de envio / recusadas pelo servidor (F9-T05). */
  readonly vendasPendentes?: StoreDeVendasPendentes;
  /** Registra erros assíncronos de sincronização em `ErrosApp` (F9-T05). */
  readonly registrarErro?: (erro: ErroApp) => void;
  /** Estado atual da conexão fornecido pela casca do app (F9-T05). */
  readonly online?: boolean;
}

export const ContextoDoPdv = createContext<DependenciasDoPdv | null>(null);

export function useDependenciasDoPdv(): DependenciasDoPdv {
  const dependencias = useContext(ContextoDoPdv);
  if (!dependencias) throw new Error('A tela do PDV precisa do ProvedorDoPdv.');
  return dependencias;
}
