// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { criarStoreDeColecao, criarStoreDeListaV1, criarVistaDeColecoes } from './storeDeColecao';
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

// F13-T01: as listas das telas de hoje são calculadas das coleções da sessão, como o listener que juntava coleções.
describe('vista de coleções', () => {
  it('só carrega com todas as fontes; recalcula a cada valor novo; repete o erro de uma fonte sem perder o valor', () => {
    const nomes = criarStoreDeColecao<readonly string[]>([]);
    const fator = criarStoreDeColecao(1);
    const calcular = vi.fn<(v: { nomes: readonly string[]; fator: number }) => number>((v) => v.nomes.length * v.fator);
    const vista = criarVistaDeColecoes({ nomes, fator }, -1, calcular);
    expect(vista.getState()).toEqual({ carregada: false, valor: -1, erro: null });

    nomes.receber(['a', 'b']);
    expect(vista.getState()).toEqual({ carregada: false, valor: -1, erro: null });
    fator.receber(10);
    expect(vista.getState()).toEqual({ carregada: true, valor: 20, erro: null });
    expect(calcular).toHaveBeenCalledTimes(1);

    const falha = erroApp('acesso.negado');
    fator.falhar(falha);
    expect(vista.getState()).toEqual({ carregada: true, valor: 20, erro: falha });
    expect(calcular).toHaveBeenCalledTimes(1);
    nomes.receber(['a']);
    expect(vista.getState()).toEqual({ carregada: true, valor: 10, erro: null });
  });

  it('criada depois das fontes: já começa com o valor e o erro delas', () => {
    const carregada = criarStoreDeColecao(2);
    carregada.receber(3);
    const comErro = criarStoreDeColecao(0);
    const falha = erroApp('rede.indisponivel');
    comErro.falhar(falha);
    expect(criarVistaDeColecoes({ carregada }, 0, (v) => v.carregada * 2).getState()).toEqual({
      carregada: true,
      valor: 6,
      erro: null,
    });
    expect(criarVistaDeColecoes({ carregada, comErro }, 0, () => 1).getState()).toEqual({
      carregada: false,
      valor: 0,
      erro: falha,
    });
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
