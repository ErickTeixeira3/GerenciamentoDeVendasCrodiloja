// O que a aba das formas de pagamento recebe da sessão (F5-T06.d; D-72): a configuração e a gravação. O `app/` monta
// o valor e o dá pelo `ProvedorDePagamentos`; sem o provedor, é erro de montagem.
import { createContext, useContext } from 'react';

import type { Result } from '@plataforma/dominio/erros';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ConfigDeTelaV1 } from '../stores';

export interface DependenciasDePagamentos {
  readonly formas: StoreDeColecao<ConfigDeTelaV1>;
  readonly salvar: (config: ConfigDeTelaV1) => Promise<Result<unknown>>;
}

export const ContextoDePagamentos = createContext<DependenciasDePagamentos | null>(null);

export function useDependenciasDePagamentos(): DependenciasDePagamentos {
  const dependencias = useContext(ContextoDePagamentos);
  if (!dependencias) throw new Error('A aba de pagamentos precisa do ProvedorDePagamentos.');
  return dependencias;
}
