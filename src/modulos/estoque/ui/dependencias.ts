// O que as telas do estoque recebem da sessão (F5-T05.c e e; D-72; plano §4.8): as listas, o depósito escolhido
// (guardado no aparelho, M15), os casos de uso do estoque e as gravações dos depósitos. O vínculo de uma origem a um
// depósito é do módulo de origens, que está acima: o `app/` o dá pronto (D-73). Sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { Deposito, SaldosPorDeposito } from '../dominio/deposito';
import type { AjusteDeEstoque, DefinicaoDeEstoque, ItemDaReposicao } from '../aplicacao/estoqueV2';
import type { MovimentoDeEstoqueDto, TransferenciaDeEstoque } from '../aplicacao/transferenciaV2';

/** A origem como o estoque a recebe: a entidade do módulo de origens, que está acima (D-73), pela forma. */
export interface OrigemDoEstoque {
  readonly id: string;
  readonly nome: string;
  readonly depositoId: string | null;
  readonly excluido: boolean;
}

export type ListasDoEstoque = {
  /** As entidades do catálogo, excluídas inclusive (F13-T02), e os saldos da loja, do próprio estoque. */
  readonly produtos: StoreDeColecao<readonly Produto[]>;
  readonly saldos: StoreDeColecao<SaldosPorDeposito>;
  readonly categorias: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
  readonly colecoes: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
  /** Os depósitos e as origens da loja, excluídos inclusive (F13-T03). */
  readonly depositos: StoreDeColecao<readonly Deposito[]>;
  readonly origens: StoreDeColecao<readonly OrigemDoEstoque[]>;
};

type Gravacao = Promise<Result<unknown>>;

export interface AcoesDoEstoque {
  readonly definir: (definicao: DefinicaoDeEstoque) => Gravacao;
  readonly ajustar: (ajuste: AjusteDeEstoque) => Gravacao;
  readonly repor: (itens: readonly ItemDaReposicao[], depositoId: string | null) => Gravacao;
  readonly transferir?: (transferencia: TransferenciaDeEstoque) => Gravacao;
  readonly listarMovimentos?: (produtoId: string, limite?: number) => Promise<MovimentoDeEstoqueDto[]>;
  readonly definirDepositoPadrao: (depositoId: string, ids: readonly string[]) => Gravacao;
  readonly criarDeposito: (dados: { nome: string; descricao: string; padrao: boolean }) => Gravacao;
  readonly atualizarDeposito: (id: string, dados: { nome: string; descricao: string }) => Gravacao;
  readonly excluirDeposito: (id: string, opcoes?: { readonly transferirParaId?: string }) => Gravacao;
  /** Liga a origem a um depósito (`null` = o padrão). */
  readonly vincularOrigem: (origemId: string, depositoId: string | null) => Gravacao;
}

export interface DependenciasDoEstoque {
  readonly listas: ListasDoEstoque;
  /** O depósito escolhido na aba Estoque (vazio = todos). */
  readonly depositoSelecionado: StoreDeSelecao;
  readonly acoes: AcoesDoEstoque;
}

export const ContextoDoEstoque = createContext<DependenciasDoEstoque | null>(null);

export function useDependenciasDoEstoque(): DependenciasDoEstoque {
  const dependencias = useContext(ContextoDoEstoque);
  if (!dependencias) throw new Error('A tela de estoque precisa do ProvedorDoEstoque.');
  return dependencias;
}
