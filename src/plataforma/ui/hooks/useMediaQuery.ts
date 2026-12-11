// Consulta de mídia como estado (F5-T02.c): reage à mudança de tamanho e de orientação sem ouvir o `resize`. Fora do
// navegador (sem `matchMedia`), é `false`. `useTablet` e `useCelularDeitado` usam os pontos de `config/breakpoints`.
import { useCallback, useSyncExternalStore } from 'react';

import { MEDIAS } from '../../config/breakpoints';

const temMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

export function useMediaQuery(consulta: string): boolean {
  const assinar = useCallback(
    (avisar: () => void) => {
      if (!temMatchMedia()) return () => undefined;
      const lista = window.matchMedia(consulta);
      lista.addEventListener('change', avisar);
      return () => lista.removeEventListener('change', avisar);
    },
    [consulta],
  );
  const ler = () => temMatchMedia() && window.matchMedia(consulta).matches;
  return useSyncExternalStore(assinar, ler, () => false);
}

/** A partir da largura de tablet (900 px). */
export const useTablet = (): boolean => useMediaQuery(MEDIAS.tablet);

/** Celular deitado (a mesma regra de `ehCelularDeitado`). */
export const useCelularDeitado = (): boolean => useMediaQuery(MEDIAS.celularDeitado);

/** O layout com painel lateral (F5-T03.b2): a partir de 900 px de largura, ou deitado com até 550 px de altura ou até 899 px de largura. */
export const usePainelLateral = (): boolean => useMediaQuery(MEDIAS.painelLateral);
