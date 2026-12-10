// Fornece o estado de conexão do aparelho (F4-T03.e).
import { type ReactNode, useMemo, useSyncExternalStore } from 'react';

import { ContextoDaConexao } from './conexao';

const assinar = (avisar: () => void) => {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
};

export function ConexaoProvider({ children }: { readonly children: ReactNode }) {
  const online = useSyncExternalStore(assinar, () => navigator.onLine);
  const valor = useMemo(() => ({ online }), [online]);
  return <ContextoDaConexao value={valor}>{children}</ContextoDaConexao>;
}
