// @vitest-environment jsdom
// As contagens das abas (F9-T06; F13-T05): desde que as promoções deixaram de ter lista da tela, o shell conta as
// entidades da sessão, sem as excluídas, o mesmo número que as listas da tela davam (elas já as tiravam).
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { criarStoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import { useContagensDasColecoes } from './colecoesDaSessao';

afterEach(cleanup);

type Item = { readonly id: string; readonly excluido: boolean };

describe('useContagensDasColecoes', () => {
  it('conta só os não excluídos; um valor que não é lista não tem contagem; o mesmo número mantém o objeto', () => {
    const produtos = criarStoreDeColecao<readonly Item[]>([]);
    const formas = criarStoreDeColecao<Readonly<Record<string, unknown>> | null>(null);
    const stores = { produtos, formas };
    const { result } = renderHook(() => useContagensDasColecoes(stores));
    expect(result.current).toEqual({ produtos: 0 });

    act(() =>
      produtos.receber([
        { id: 'p1', excluido: false },
        { id: 'p2', excluido: true },
      ]),
    );
    expect(result.current).toEqual({ produtos: 1 });
    const antes = result.current;
    act(() =>
      produtos.receber([
        { id: 'p1', excluido: false },
        { id: 'p3', excluido: true },
      ]),
    );
    expect(result.current).toBe(antes);
    act(() => formas.receber({ pix: {} }));
    expect(result.current).toBe(antes);
  });
});
