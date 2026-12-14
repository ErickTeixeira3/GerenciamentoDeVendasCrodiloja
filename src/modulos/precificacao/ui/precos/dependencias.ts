// O que a seção Regras de Preço e a aba de origens recebem da sessão (F5-T06.a; D-72; plano §4.8), como o PDV: as
// listas, a origem do topo (o "PDV" da regra a troca), as ações das regras e o pedido de abrir as origens (o modal é
// do shell). O `app/` monta o valor e o dá pelo `ProvedorDaPrecificacao`; sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

/** A regra como a tela a grava hoje (D-82). */
export type RegraDaTelaV1 = Readonly<Record<string, unknown>>;

export interface AcoesDasRegras {
  readonly criar: (regra: RegraDaTelaV1) => Promise<Result<unknown>>;
  readonly atualizar: (id: string, regra: RegraDaTelaV1) => Promise<Result<unknown>>;
  readonly alternarAtivo: (id: string, ativoAtual: unknown) => Promise<Result<unknown>>;
  readonly excluir: (id: string) => Promise<Result<unknown>>;
}

export interface DependenciasDaPrecificacao {
  readonly listas: {
    readonly regras: StoreDeColecao<ListaDeTelaV1>;
    readonly origens: StoreDeColecao<ListaDeTelaV1>;
    readonly produtos: StoreDeColecao<ListaDeTelaV1>;
    readonly categorias: StoreDeColecao<ListaDeTelaV1>;
    readonly colecoes: StoreDeColecao<ListaDeTelaV1>;
  };
  readonly origemAtual: StoreDeSelecao;
  readonly acoes: AcoesDasRegras;
  /** Abre a gestão das origens (o modal do shell). */
  readonly abrirOrigens: () => void;
}

export const ContextoDaPrecificacao = createContext<DependenciasDaPrecificacao | null>(null);

export function useDependenciasDaPrecificacao(): DependenciasDaPrecificacao {
  const dependencias = useContext(ContextoDaPrecificacao);
  if (!dependencias) throw new Error('A tela de preços precisa do ProvedorDaPrecificacao.');
  return dependencias;
}
