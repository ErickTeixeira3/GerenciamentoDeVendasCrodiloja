// O que as telas do catálogo recebem da sessão (F5-T05; D-72; plano §4.8): as listas e as gravações de produtos,
// categorias e coleções, no formato de hoje (D-82). O `app/` monta o valor e o dá pelo `ProvedorDoCatalogo`.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, ObjetoDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

export type ListasDoCatalogo = {
  readonly produtos: StoreDeColecao<ListaDeTelaV1>;
  readonly categorias: StoreDeColecao<ListaDeTelaV1>;
  readonly colecoes: StoreDeColecao<ListaDeTelaV1>;
};

/** O produto como o formulário o grava (preços em reais, como hoje). */
export interface ProdutoDoFormularioV1 {
  readonly nome: string;
  readonly preco: number;
  readonly precoCusto: number;
  readonly categoriaId: string;
  readonly colecaoId: string;
  readonly ativo: boolean;
  readonly fotoUrl: string;
  readonly miniatura?: string;
  readonly estoque?: number;
}

type Gravacao = Promise<Result<unknown>>;

export interface AcoesDaClassificacao {
  readonly criar: (nome: string) => Gravacao;
  readonly renomear: (id: string, nome: string) => Gravacao;
  readonly excluir: (id: string) => Gravacao;
}

export interface AcoesDoCatalogo {
  readonly produtos: {
    readonly criar: (produto: ProdutoDoFormularioV1) => Gravacao;
    readonly atualizar: (id: string, produto: ProdutoDoFormularioV1, anterior: ObjetoDeTelaV1) => Gravacao;
    readonly alternarAtivo: (id: string, ativoAtual: boolean) => Gravacao;
    readonly excluir: (id: string) => Gravacao;
    readonly lerFoto?: (id: string) => Promise<string | null>;
  };
  readonly categorias: AcoesDaClassificacao;
  readonly colecoes: AcoesDaClassificacao;
}

export interface DependenciasDoCatalogo {
  readonly listas: ListasDoCatalogo;
  readonly acoes: AcoesDoCatalogo;
}

export const ContextoDoCatalogo = createContext<DependenciasDoCatalogo | null>(null);

export function useDependenciasDoCatalogo(): DependenciasDoCatalogo {
  const dependencias = useContext(ContextoDoCatalogo);
  if (!dependencias) throw new Error('A tela de produtos precisa do ProvedorDoCatalogo.');
  return dependencias;
}
