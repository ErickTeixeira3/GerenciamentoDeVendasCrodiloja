// Os valores de várias stores de coleção num objeto só (F4-T01.c), para o shell antigo repassar como props até a F5.
// O objeto só muda quando algum valor muda, para não renderizar à toa. Sem stores (antes da sessão), devolve o vazio.
import { useCallback, useRef, useSyncExternalStore } from 'react';

import type { StoreDeColecao } from './storeDeColecao';

type Stores = Readonly<Record<string, StoreDeColecao<unknown>>>;
type Valores<S extends Stores> = { readonly [K in keyof S]: S[K] extends StoreDeColecao<infer T> ? T : never };

export function useValores<S extends Stores>(stores: S | null, vazio: Valores<S>): Valores<S> {
  const ultimo = useRef<{ stores: S | null; valores: Valores<S> }>({ stores: null, valores: vazio });
  const assinar = useCallback(
    (avisar: () => void) => {
      const cancelar = Object.values(stores ?? {}).map((s) => s.subscribe(avisar));
      return () => cancelar.forEach((c) => c());
    },
    [stores],
  );
  const ler = useCallback((): Valores<S> => {
    if (!stores) return vazio;
    const atual = Object.fromEntries(Object.entries(stores).map(([k, s]) => [k, s.getState().valor])) as Valores<S>;
    const anterior = ultimo.current;
    const igual =
      anterior.stores === stores &&
      Object.keys(atual).every((k) => atual[k as keyof S] === anterior.valores[k as keyof S]);
    if (igual) return anterior.valores;
    ultimo.current = { stores, valores: atual };
    return atual;
  }, [stores, vazio]);
  return useSyncExternalStore(assinar, ler);
}
