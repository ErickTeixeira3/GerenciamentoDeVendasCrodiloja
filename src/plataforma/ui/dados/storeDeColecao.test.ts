// A coleção sob demanda (F14-T04.b; AF-30, plano §10): a fonte só fica ligada enquanto alguém assina a store.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { erroApp } from '../../dominio/erros';
import { criarStoreDeColecao, valorCarregado } from './storeDeColecao';

const nada = () => undefined;
let desligarFonte = vi.fn<() => void>();
let fonte = vi.fn<() => () => void>();

beforeEach(() => {
  vi.useFakeTimers();
  desligarFonte = vi.fn<() => void>();
  fonte = vi.fn<() => () => void>(() => desligarFonte);
});
afterEach(() => vi.useRealTimers());

describe('store de coleção', () => {
  it('comum: liga a fonte na hora, com ou sem assinante, e a desliga no fim', () => {
    const store = criarStoreDeColecao<readonly number[]>([]);
    const desligar = store.ligar(fonte);
    expect(store.sobDemanda).toBe(false);
    expect(fonte).toHaveBeenCalledTimes(1);
    desligar();
    expect(desligarFonte).toHaveBeenCalledTimes(1);
  });

  it('sob demanda: o 1º assinante liga a fonte, e a saída do último a desliga na volta do laço', () => {
    const store = criarStoreDeColecao<Record<string, number>>({}, { sobDemanda: true });
    store.ligar(fonte);
    expect(store.sobDemanda).toBe(true);
    expect(fonte).not.toHaveBeenCalled();

    const sairA = store.subscribe(nada);
    const sairB = store.subscribe(nada);
    expect(fonte).toHaveBeenCalledTimes(1);
    sairA();
    sairA();
    sairB();
    expect(desligarFonte).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(desligarFonte).toHaveBeenCalledTimes(1);

    store.subscribe(nada);
    expect(fonte).toHaveBeenCalledTimes(2);
  });

  it('valorCarregado: espera o 1º valor, e a falha antes dele não vira lista vazia (F15-T05.e)', async () => {
    const store = criarStoreDeColecao<readonly number[]>([]);
    const espera = valorCarregado(store);
    store.receber([1, 2]);
    await expect(espera).resolves.toEqual([1, 2]);
    // Já carregada, vale o último valor, mesmo com o listener em erro (M8).
    store.falhar(erroApp('rede.indisponivel'));
    await expect(valorCarregado(store)).resolves.toEqual([1, 2]);

    const ilegivel = criarStoreDeColecao<readonly number[]>([]);
    const falha = valorCarregado(ilegivel);
    ilegivel.falhar(erroApp('rede.indisponivel'));
    await expect(falha).rejects.toMatchObject({ codigo: 'rede.indisponivel' });
  });

  it('sob demanda: quem remonta antes da volta do laço não derruba a fonte', () => {
    const store = criarStoreDeColecao<Record<string, number>>({}, { sobDemanda: true });
    store.ligar(fonte);
    store.subscribe(nada)();
    store.subscribe(nada);
    vi.runAllTimers();
    expect(fonte).toHaveBeenCalledTimes(1);
    expect(desligarFonte).not.toHaveBeenCalled();
  });

  it('sob demanda: assinada antes de ligar, liga na hora; desligada, guarda o valor e não liga mais', () => {
    const store = criarStoreDeColecao<Record<string, number>>({}, { sobDemanda: true });
    const ouvinte = vi.fn<() => void>();
    const sair = store.subscribe(ouvinte);
    const desligar = store.ligar(fonte);
    expect(fonte).toHaveBeenCalledTimes(1);

    store.receber({ d1: 3 });
    expect(ouvinte).toHaveBeenCalledTimes(1);
    desligar();
    expect(desligarFonte).toHaveBeenCalledTimes(1);
    expect(store.getState()).toMatchObject({ carregada: true, valor: { d1: 3 } });

    sair();
    store.subscribe(nada);
    vi.runAllTimers();
    expect(fonte).toHaveBeenCalledTimes(1);
    expect(desligarFonte).toHaveBeenCalledTimes(1);
  });
});
