// O aparelho está conectado? (F14-T03.c): segue o `navigator.onLine` e os eventos `online` e `offline`. O
// `ConexaoProvider` do app usa este hook, e as telas dos módulos também, sem depender do `app/` (D-72): um cadastro com
// limite do plano só é salvo com conexão (plano §4.6, passo 5). Fora do navegador, conta como conectado.
import { useSyncExternalStore } from 'react';

const assinar = (avisar: () => void) => {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
};

export function useOnline(): boolean {
  return useSyncExternalStore(
    assinar,
    () => navigator.onLine,
    () => true,
  );
}
