// O que as telas do catálogo recebem da sessão (F5-T05, F13-T02; D-72; plano §4.8): as coleções e as gravações de
// produtos, categorias e coleções, como as entidades do domínio (excluídas inclusive), em centavos, e os saldos do
// estoque, que está acima (D-73). O `app/` monta o valor e o dá pelo `ProvedorDoCatalogo`.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, DadosDoProduto, Produto, SaldosDoCatalogo } from '../dominio/entidades';

export type ListasDoCatalogo = {
  readonly produtos: StoreDeColecao<readonly Produto[]>;
  /** Os saldos dos depósitos da loja, do estoque (D-73). */
  readonly saldos: StoreDeColecao<SaldosDoCatalogo>;
  readonly categorias: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
  readonly colecoes: StoreDeColecao<readonly ClassificacaoDoCatalogo[]>;
};

type Gravacao = Promise<Result<unknown>>;

export interface AcoesDaClassificacao {
  readonly criar: (nome: string) => Gravacao;
  readonly renomear: (id: string, nome: string) => Gravacao;
  readonly excluir: (id: string) => Gravacao;
}

export interface AcoesDoCatalogo {
  readonly produtos: {
    readonly criar: (produto: DadosDoProduto) => Gravacao;
    /** `anterior` é o produto como o formulário o abriu: a versão e a foto conferem a edição (F11-T07.c). */
    readonly atualizar: (id: string, produto: DadosDoProduto, anterior: Produto) => Gravacao;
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
