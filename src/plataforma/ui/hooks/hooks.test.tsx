// @vitest-environment jsdom
// useMediaQuery, useAsyncAction e usePersistentState (F5-T02.c).
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { criarArmazenamentoDaSessao, type ArmazenamentoLocal } from '../../aplicacao/armazenamentoLocal';
import { MEDIAS } from '../../config/breakpoints';
import { useAsyncAction } from './useAsyncAction';
import { useCelularDeitado, useMediaQuery, useTablet } from './useMediaQuery';
import { usePersistentState } from './usePersistentState';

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
    const media = mediaFalsa({ [MEDIAS.tablet]: true });
    const tablet = renderHook(() => useTablet());
    const deitado = renderHook(() => useCelularDeitado());
    expect(tablet.result.current).toBe(true);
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
    expect(MEDIAS.tablet).toBe('(min-width: 900px)');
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

function armazenamentoEmMemoria(): ArmazenamentoLocal & { dados: Map<string, string> } {
  const dados = new Map<string, string>();
  return {
    dados,
    ler: (c) => dados.get(c) ?? null,
    gravar: (c, v) => void dados.set(c, v),
    remover: (c) => void dados.delete(c),
    chaves: () => [...dados.keys()],
  };
}

const ehLista = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const LOJA_1 = { uid: 'u1', empresaId: 'crodiloja', lojaId: 'principal' };
const LOJA_2 = { uid: 'u1', empresaId: 'crodiloja', lojaId: 'outra' };

describe('usePersistentState', () => {
  it('lê e grava nas chaves da sessão; valor inválido vale como inicial (M15)', () => {
    const base = armazenamentoEmMemoria();
    base.gravar('produtos:u1:crodiloja:principal:filtros', '{"quebrado":');
    const sessao = criarArmazenamentoDaSessao(base, LOJA_1);
    const { result } = renderHook(() => usePersistentState(sessao, 'produtos', 'filtros', [], ehLista));
    expect(result.current[0]).toEqual([]);
    act(() => result.current[1](['a']));
    act(() => result.current[1]((anterior) => [...anterior, 'b']));
    expect(result.current[0]).toEqual(['a', 'b']);
    expect(base.ler('produtos:u1:crodiloja:principal:filtros')).toBe('["a","b"]');
  });

  it('troca de loja relê; sem sessão, só vive na tela', () => {
    const base = armazenamentoEmMemoria();
    base.gravar('produtos:u1:crodiloja:outra:filtros', '["x"]');
    const loja1 = criarArmazenamentoDaSessao(base, LOJA_1);
    const loja2 = criarArmazenamentoDaSessao(base, LOJA_2);
    const { result, rerender } = renderHook(
      ({ sessao, nome }) => usePersistentState(sessao, 'produtos', nome, ['padrao'], ehLista),
      { initialProps: { sessao: loja1 as typeof loja1 | null, nome: 'filtros' } },
    );
    expect(result.current[0]).toEqual(['padrao']);
    rerender({ sessao: loja2, nome: 'filtros' });
    expect(result.current[0]).toEqual(['x']);
    rerender({ sessao: loja2, nome: 'ordem' });
    expect(result.current[0]).toEqual(['padrao']);
    rerender({ sessao: null, nome: 'ordem' });
    act(() => result.current[1](['y']));
    expect(result.current[0]).toEqual(['y']);
    expect(base.chaves()).toEqual(['produtos:u1:crodiloja:outra:filtros']);
  });
});
