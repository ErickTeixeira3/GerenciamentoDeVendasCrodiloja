// @vitest-environment jsdom
// useMediaQuery e useAsyncAction (F5-T02.c).
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MEDIAS } from '../../config/breakpoints';
import { useAsyncAction } from './useAsyncAction';
import { useCelularDeitado, useMediaQuery, usePainelLateral } from './useMediaQuery';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mediaFalsa(inicial: Record<string, boolean>) {
  const estado = { ...inicial };
  const ouvintes = new Map<string, Set<() => void>>();
  const matchMedia = (consulta: string) => ({
    get matches() {
      return estado[consulta] ?? false;
    },
    addEventListener: (_: string, f: () => void) => {
      ouvintes.set(consulta, (ouvintes.get(consulta) ?? new Set()).add(f));
    },
    removeEventListener: (_: string, f: () => void) => ouvintes.get(consulta)?.delete(f),
  });
  vi.stubGlobal('matchMedia', matchMedia);
  return {
    mudar(consulta: string, valor: boolean) {
      estado[consulta] = valor;
      for (const f of ouvintes.get(consulta) ?? []) f();
    },
    ouvindo: (consulta: string) => ouvintes.get(consulta)?.size ?? 0,
  };
}

describe('useMediaQuery', () => {
  it('acompanha a consulta e para de ouvir ao desmontar', () => {
    const media = mediaFalsa({ [MEDIAS.painelLateral]: true });
    const painel = renderHook(() => usePainelLateral());
    const deitado = renderHook(() => useCelularDeitado());
    expect(painel.result.current).toBe(true);
    expect(deitado.result.current).toBe(false);
    act(() => media.mudar(MEDIAS.celularDeitado, true));
    expect(deitado.result.current).toBe(true);
    deitado.unmount();
    expect(media.ouvindo(MEDIAS.celularDeitado)).toBe(0);
  });

  it('sem matchMedia, é falso', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(renderHook(() => useMediaQuery('(min-width: 1px)')).result.current).toBe(false);
  });

  it('as consultas usam os pontos de quebra', () => {
    expect(MEDIAS.celularDeitado).toBe('(orientation: landscape) and (max-height: 550px) and (max-width: 1050px)');
  });
});

describe('useAsyncAction', () => {
  it('trava enquanto roda: a 2ª chamada no mesmo instante é ignorada (M1, M10)', async () => {
    let terminar: (valor: string) => void = () => undefined;
    const acao = vi.fn<(n: number) => Promise<string>>(
      () =>
        new Promise((resolver) => {
          terminar = resolver;
        }),
    );
    const { result } = renderHook(() => useAsyncAction(acao));
    let primeira: Promise<string | undefined> = Promise.resolve(undefined);
    let segunda: Promise<string | undefined> = Promise.resolve(undefined);
    act(() => {
      primeira = result.current.executar(1);
      segunda = result.current.executar(2);
    });
    expect(result.current.executando).toBe(true);
    expect(acao).toHaveBeenCalledOnce();
    expect(await segunda).toBeUndefined();
    await act(async () => {
      terminar('ok');
      expect(await primeira).toBe('ok');
    });
    expect(result.current.executando).toBe(false);
  });

  it('o erro chega a quem chamou, com a trava solta', async () => {
    const { result } = renderHook(() => useAsyncAction(() => Promise.reject(new Error('falhou'))));
    await act(async () => {
      await expect(result.current.executar()).rejects.toThrow('falhou');
    });
    expect(result.current.executando).toBe(false);
  });
});
