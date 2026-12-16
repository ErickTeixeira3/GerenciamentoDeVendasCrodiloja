// O que a tela do histórico de vendas recebe da sessão (F5-T04.a, F7-T04, F7-T06; D-72, D-75; plano §4.8):
// listas reativas, origem escolhida, leitor histórico versionado para edição v2, permissão `custo.ver` e casos de uso.
import { createContext, useContext } from 'react';

import type { ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import type { Result } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, ObjetoDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { DocumentoDaVendaV1 } from '../../aplicacao/vendasV2';
import type { ProdutoParaEdicaoV2 } from '../../dominio/edicao/edicaoV2';

/** O caso de uso `vendas.editar` da sessão. */
export type EditarVenda = (vendaId: string, venda: DocumentoDaVendaV1) => Promise<Result<void>>;

/** As listas da sessão. */
export type ListasDoHistorico = {
  readonly vendas: StoreDeColecao<ListaDeTelaV1>;
  readonly origens: StoreDeColecao<ListaDeTelaV1>;
  readonly produtos: StoreDeColecao<ListaDeTelaV1>;
  readonly categorias: StoreDeColecao<ListaDeTelaV1>;
  readonly colecoes: StoreDeColecao<ListaDeTelaV1>;
  readonly regras: StoreDeColecao<ListaDeTelaV1>;
};

export interface ContextoHistoricoCarregado {
  readonly regra: RegraDePreco | null;
  readonly promocoes: readonly Promocao[];
  readonly pagamentos: ConfigDePagamentos;
  readonly produtosPorId: ReadonlyMap<string, ProdutoParaEdicaoV2>;
  readonly semContextoHistorico: boolean;
}

/** Leituras históricas (`Versoes`) e depósito atual da origem para a edição v2 (§5.7, F7-T04). */
export interface FonteDeEdicaoV2 {
  readonly carregarContexto: (venda: ObjetoDeTelaV1) => Promise<ContextoHistoricoCarregado>;
  readonly carregarRegraVigente: (origemId: string, em: Date) => Promise<RegraDePreco | null>;
  readonly lerDepositoDaOrigem: (origemId: string) => Promise<string | null>;
  readonly carregarProdutoVigente: (produtoId: string, em: Date) => Promise<ProdutoParaEdicaoV2 | null>;
}

/** O caso de uso `vendas.cancelar` da sessão. */
export type CancelarVenda = (vendaId: string) => Promise<Result<void>>;

export interface DependenciasDoHistorico {
  readonly listas: ListasDoHistorico;
  readonly origemAtual: StoreDeColecao<string>;
  readonly editar: EditarVenda;
  readonly cancelar: CancelarVenda;
  /** Permissão `custo.ver` do usuário na loja (D-29); padrão `true` se omitida em testes legados. */
  readonly veCusto?: boolean;
  /** Leitor das definições da época e depósito da origem para edição v2 (F7-T04). */
  readonly edicaoV2?: FonteDeEdicaoV2;
}

export const ContextoDoHistorico = createContext<DependenciasDoHistorico | null>(null);

export function useDependenciasDoHistorico(): DependenciasDoHistorico {
  const dependencias = useContext(ContextoDoHistorico);
  if (!dependencias) throw new Error('A tela de vendas precisa do ProvedorDoHistorico.');
  return dependencias;
}
