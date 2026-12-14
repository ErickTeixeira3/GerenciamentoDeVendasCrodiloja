// O que a aba de promoções recebe da sessão (F5-T06.c; D-72): as listas e as ações das promoções. O `app/` monta o
// valor e o dá pelo `ProvedorDasPromocoes`; sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

/** A promoção como a tela a grava hoje (D-82). */
export type PromocaoDaTelaV1 = Readonly<Record<string, unknown>>;

export interface AcoesDasPromocoes {
  readonly criar: (promocao: PromocaoDaTelaV1) => Promise<Result<unknown>>;
  readonly atualizar: (id: string, promocao: PromocaoDaTelaV1) => Promise<Result<unknown>>;
  readonly alternarAtivo: (id: string, ativoAtual: unknown) => Promise<Result<unknown>>;
  readonly excluir: (id: string) => Promise<Result<unknown>>;
}

export interface DependenciasDasPromocoes {
  readonly listas: {
    readonly promocoes: StoreDeColecao<ListaDeTelaV1>;
    readonly origens: StoreDeColecao<ListaDeTelaV1>;
    readonly produtos: StoreDeColecao<ListaDeTelaV1>;
    readonly categorias: StoreDeColecao<ListaDeTelaV1>;
    readonly colecoes: StoreDeColecao<ListaDeTelaV1>;
  };
  readonly acoes: AcoesDasPromocoes;
}

export const ContextoDasPromocoes = createContext<DependenciasDasPromocoes | null>(null);

export function useDependenciasDasPromocoes(): DependenciasDasPromocoes {
  const dependencias = useContext(ContextoDasPromocoes);
  if (!dependencias) throw new Error('A aba de promoções precisa do ProvedorDasPromocoes.');
  return dependencias;
}
