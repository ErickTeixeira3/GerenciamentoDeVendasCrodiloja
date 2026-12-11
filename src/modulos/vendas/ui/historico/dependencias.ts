// O que a tela do histórico de vendas recebe da sessão (F5-T04.a; D-72; plano §4.8), como a do PDV: as listas, a
// origem escolhida no topo (o filtro começa nela) e os casos de uso que editam e cancelam a venda. O `app/` monta o
// valor e o dá pelo `ProvedorDoHistorico`; sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { ListaDeTelaV1, StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { EditarVenda } from './editar/useEditarVenda';

/** As listas como as telas antigas as recebem (D-82), até a F6-T02. */
export type ListasDoHistorico = {
  readonly vendas: StoreDeColecao<ListaDeTelaV1>;
  readonly origens: StoreDeColecao<ListaDeTelaV1>;
  readonly produtos: StoreDeColecao<ListaDeTelaV1>;
  readonly categorias: StoreDeColecao<ListaDeTelaV1>;
  readonly colecoes: StoreDeColecao<ListaDeTelaV1>;
  readonly regras: StoreDeColecao<ListaDeTelaV1>;
};

/** O caso de uso `vendas.cancelar` da sessão. */
export type CancelarVenda = (vendaId: string) => Promise<Result<void>>;

export interface DependenciasDoHistorico {
  readonly listas: ListasDoHistorico;
  readonly origemAtual: StoreDeColecao<string>;
  readonly editar: EditarVenda;
  readonly cancelar: CancelarVenda;
}

export const ContextoDoHistorico = createContext<DependenciasDoHistorico | null>(null);

export function useDependenciasDoHistorico(): DependenciasDoHistorico {
  const dependencias = useContext(ContextoDoHistorico);
  if (!dependencias) throw new Error('A tela de vendas precisa do ProvedorDoHistorico.');
  return dependencias;
}
