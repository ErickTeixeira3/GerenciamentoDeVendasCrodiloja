// O que a aba de promoções recebe da sessão (F5-T06.c, F13-T04; D-72): as coleções como entidades (excluídas inclusive)
// e as ações das promoções. O `app/` monta o valor e o dá pelo `ProvedorDasPromocoes`; sem o provedor, é erro de
// montagem.
import { createContext, useContext } from 'react';

import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { DadosDaPromocao, EstrategiasDePromocao, PromocaoCadastrada } from '../../dominio/promocao';

export interface AcoesDasPromocoes {
  readonly criar: (promocao: DadosDaPromocao) => Promise<Result<unknown>>;
  readonly atualizar: (id: string, promocao: DadosDaPromocao) => Promise<Result<unknown>>;
  readonly alternarAtivo: (id: string, ativoAtual: boolean) => Promise<Result<unknown>>;
  readonly excluir: (id: string) => Promise<Result<unknown>>;
}

/** As coleções da sessão (um `type`, para servir ao `useValores`). */
export type ListasDasPromocoes = {
  readonly promocoes: StoreDeColecao<readonly PromocaoCadastrada[]>;
  readonly origens: StoreDeColecao<readonly Origem[]>;
  readonly produtos: StoreDeColecao<readonly Produto[]>;
  readonly categorias: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
  readonly colecoes: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
};

export interface DependenciasDasPromocoes {
  readonly listas: ListasDasPromocoes;
  readonly acoes: AcoesDasPromocoes;
  /** Os tipos de promoção: o registro montado na raiz de composição (F14-T02.b). */
  readonly estrategias: EstrategiasDePromocao;
}

export const ContextoDasPromocoes = createContext<DependenciasDasPromocoes | null>(null);

export function useDependenciasDasPromocoes(): DependenciasDasPromocoes {
  const dependencias = useContext(ContextoDasPromocoes);
  if (!dependencias) throw new Error('A aba de promoções precisa do ProvedorDasPromocoes.');
  return dependencias;
}
