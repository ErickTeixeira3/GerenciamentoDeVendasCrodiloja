// O que a tela do PDV recebe da sessão (F5-T03.b2; D-72; plano §4.8): as listas das coleções, a origem escolhida, o
// rascunho do carrinho e o caso de uso que registra a venda. A raiz de composição (`app/`) monta o valor e o dá pelo
// `ProvedorDoPdv`; a tela (`TelaDoPdv`, sem props) o lê com `useDependenciasDoPdv`. Sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { Deposito } from '@modulos/estoque/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import type { ConfiguracaoDasFormas } from '@modulos/pagamentos/publico/dominio';
import type { RegraCadastrada } from '@modulos/precificacao/publico/dominio';
import type { PromocaoCadastrada } from '@modulos/promocoes/publico/dominio';
import type { ErroApp } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { FonteDeRankingDeCategorias } from '../../aplicacao/relatoriosPortas';
import type { StoreDoCarrinho } from '../carrinho';
import type { StoreDeVendasPendentes } from '../vendasPendentes';
import type { RegistrarVenda } from './useFinalizarVenda';

/**
 * As coleções da sessão como entidades (F13-T05; antes, as listas das telas antigas, D-82), excluídas inclusive (um
 * `type`, para servir ao `useValores`). As vendas, só nos testes, até a F13-T07.
 */
export type ListasDoPdv = {
  readonly produtos: StoreDeColecao<readonly Produto[]>;
  readonly categorias: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
  readonly origens: StoreDeColecao<readonly Origem[]>;
  readonly depositos: StoreDeColecao<readonly Deposito[]>;
  readonly regras: StoreDeColecao<readonly RegraCadastrada[]>;
  readonly promocoes: StoreDeColecao<readonly PromocaoCadastrada[]>;
  readonly vendas?: StoreDeColecao<ListaDeTelaV1>;
  /** As formas gravadas da loja, ou `null` sem o documento. */
  readonly formas: StoreDeColecao<ConfiguracaoDasFormas | null>;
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
