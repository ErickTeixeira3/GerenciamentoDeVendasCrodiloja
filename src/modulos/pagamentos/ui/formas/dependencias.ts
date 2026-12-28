// O que a aba das formas de pagamento recebe da sessão (F5-T06.d, F13-T04; D-72): as formas gravadas (as entidades,
// `null` enquanto a loja não tem o documento) e a gravação, em centavos e bp. O `app/` monta o valor e o dá pelo
// `ProvedorDePagamentos`; sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ConfigDePagamentos, ConfiguracaoDasFormas } from '../../dominio/configuracao';
import type { FormasDePagamento } from '../../dominio/formas';

export interface DependenciasDePagamentos {
  readonly formas: StoreDeColecao<ConfiguracaoDasFormas | null>;
  /** As formas registradas, uma por cartão: o registro montado na raiz de composição (F14-T02.b). */
  readonly formasRegistradas: FormasDePagamento;
  readonly salvar: (config: ConfigDePagamentos) => Promise<Result<unknown>>;
}

export const ContextoDePagamentos = createContext<DependenciasDePagamentos | null>(null);

export function useDependenciasDePagamentos(): DependenciasDePagamentos {
  const dependencias = useContext(ContextoDePagamentos);
  if (!dependencias) throw new Error('A aba de pagamentos precisa do ProvedorDePagamentos.');
  return dependencias;
}
