// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { criarStoreDeColecao, criarStoreDeListaV1 } from './storeDeColecao';
import { useValores } from './useValores';
import { erroApp } from '../../dominio/erros';

describe('store de coleção', () => {
  it('começa sem carregar; recebe, guarda o erro sem perder o valor e limpa o erro no valor seguinte', () => {
    const store = criarStoreDeListaV1();
    expect(store.getState()).toEqual({ carregada: false, valor: [], erro: null });
    store.receber([{ id: 'a' }]);
    expect(store.getState()).toEqual({ carregada: true, valor: [{ id: 'a' }], erro: null });
    const falha = erroApp('acesso.negado');
    store.falhar(falha);
    expect(store.getState()).toEqual({ carregada: true, valor: [{ id: 'a' }], erro: falha });
    store.receber([]);
    expect(store.getState()).toEqual({ carregada: true, valor: [], erro: null });
  });
});

const VAZIO = { nomes: [] as readonly string[], total: 0 };
const aoRenderizar = vi.fn<() => void>();

function Tela({
  stores,
}: {
  stores: { nomes: ReturnType<typeof criarNomes>; total: ReturnType<typeof criarTotal> } | null;
}) {
  const { nomes, total } = useValores(stores, VAZIO);
  aoRenderizar();
  return <p>{`${nomes.join(',')}|${total}`}</p>;
}
const criarNomes = () => criarStoreDeColecao<readonly string[]>([]);
const criarTotal = () => criarStoreDeColecao(0);

describe('useValores', () => {
  it('sem stores mostra o vazio; com stores, acompanha os valores e não renderiza quando só o erro muda', () => {
    const { rerender } = render(<Tela stores={null} />);
    expect(screen.getByText('|0')).toBeTruthy();
    const stores = { nomes: criarNomes(), total: criarTotal() };
    rerender(<Tela stores={stores} />);
    act(() => stores.nomes.receber(['a', 'b']));
    act(() => stores.total.receber(2));
    expect(screen.getByText('a,b|2')).toBeTruthy();
    const antes = aoRenderizar.mock.calls.length;
    act(() => stores.total.falhar(erroApp('rede.indisponivel')));
    expect(aoRenderizar).toHaveBeenCalledTimes(antes);
    expect(screen.getByText('a,b|2')).toBeTruthy();
  });
});
