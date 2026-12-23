// O que a seção Regras de Preço e a aba de origens recebem da sessão (F5-T06.a, F13-T04; D-72; plano §4.8), como o PDV:
// as coleções como entidades (excluídas inclusive), a origem do topo (o "PDV" da regra a troca), as ações das regras e
// o pedido de abrir as origens (o modal é do shell). O `app/` monta o valor e o dá pelo `ProvedorDaPrecificacao`; sem
// o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { ClassificacaoDoCatalogo, Produto } from '@modulos/catalogo/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeSelecao } from '@plataforma/ui/dados/selecao';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { DadosDaRegra, RegraCadastrada } from '../../dominio/regra';

export interface AcoesDasRegras {
  readonly criar: (regra: DadosDaRegra) => Promise<Result<unknown>>;
  readonly atualizar: (id: string, regra: DadosDaRegra) => Promise<Result<unknown>>;
  readonly alternarAtivo: (id: string, ativoAtual: boolean) => Promise<Result<unknown>>;
  readonly excluir: (id: string) => Promise<Result<unknown>>;
}

/** As coleções da sessão (um `type`, para servir ao `useValores`). */
export type ListasDaPrecificacao = {
  readonly regras: StoreDeColecao<readonly RegraCadastrada[]>;
  readonly origens: StoreDeColecao<readonly Origem[]>;
  readonly produtos: StoreDeColecao<readonly Produto[]>;
  readonly categorias: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
  readonly colecoes: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
};

export interface DependenciasDaPrecificacao {
  readonly listas: ListasDaPrecificacao;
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
