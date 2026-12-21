// O que a tela do histórico de vendas recebe da sessão (F5-T04.a, F7-T04, F7-T06, F9-T02; D-72, D-75; plano §4.8):
// listas reativas, paginação por cursor, indicadores via resumos, origem escolhida, leitor histórico v2 e casos de uso.
import { createContext, useContext } from 'react';

import type { ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import type { Result } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, ObjetoDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { FonteDeHistoricoPaginado } from '../../aplicacao/consultaHistorico';
import type { FonteDeIndicadoresDeVendas } from '../../aplicacao/relatoriosPortas';
import type { DocumentoDaVendaV1 } from '../../aplicacao/vendasV2';
import type { ProdutoParaEdicaoV2 } from '../../dominio/edicao/edicaoV2';

/** O caso de uso `vendas.editar` da sessão. */
export type EditarVenda = (vendaId: string, venda: DocumentoDaVendaV1) => Promise<Result<void>>;

/** As listas da sessão (`vendas` é opcional desde a F9-T02, substituída por `fontePaginada`). */
export type ListasDoHistorico = {
  readonly vendas?: StoreDeColecao<ListaDeTelaV1>;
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

/** A regra da origem vigente na época da venda e o número da versão dela, para o `contextoPreco` (F11-T04, AF-05). */
export interface RegraVigenteDaEdicao {
  readonly regra: RegraDePreco;
  readonly versao: number | null;
}

/** Leituras históricas (`Versoes`) e depósito atual da origem para a edição v2 (§5.7, F7-T04). */
export interface FonteDeEdicaoV2 {
  readonly carregarContexto: (venda: ObjetoDeTelaV1) => Promise<ContextoHistoricoCarregado>;
  readonly carregarRegraVigente: (origemId: string, em: Date) => Promise<RegraVigenteDaEdicao | null>;
  /** O depósito da origem; sem ele, o padrão da loja, como a gravação faz (F11-T04). */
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
  /** Consulta paginada por cursor de `Vendas` (F9-T02). */
  readonly fontePaginada?: FonteDeHistoricoPaginado;
  /** KPIs calculados via `Resumos` (F9-T02). */
  readonly fonteIndicadores?: FonteDeIndicadoresDeVendas;
  /** Listener leve sobre `Resumos` do período para atualizar página e KPIs após alterações (F9-T02). */
  readonly observarMudancas?: (
    inicio: string,
    fim: string,
    aoMudar: () => void,
    aoFalhar: (erro: unknown) => void,
  ) => () => void;
}

export const ContextoDoHistorico = createContext<DependenciasDoHistorico | null>(null);

export function useDependenciasDoHistorico(): DependenciasDoHistorico {
  const dependencias = useContext(ContextoDoHistorico);
  if (!dependencias) throw new Error('A tela de vendas precisa do ProvedorDoHistorico.');
  return dependencias;
}
