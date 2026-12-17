// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  aplicarAtualizacao,
  atualizacaoDisponivel,
  deveRegistrarPwa,
  iniciarPwa,
  observarAtualizacaoPwa,
  redefinirPwaParaTeste,
  type ContainerServiceWorker,
  type RegistroServiceWorker,
} from './pwa';

function criarServiceWorkerFalso(opcoes?: {
  controller?: unknown;
  waiting?: RegistroServiceWorker['waiting'];
  falharRegistro?: boolean;
}) {
  const ouvintesSw = new Map<string, (() => void)[]>();
  const ouvintesRegistro = new Map<string, (() => void)[]>();
  const ouvintesInstalacao = new Map<string, (() => void)[]>();

  let state = 'installing';
  const installing = {
    get state() {
      return state;
    },
    addEventListener(evento: 'statechange', ouvinte: () => void) {
      const lista = ouvintesInstalacao.get(evento) ?? [];
      lista.push(ouvinte);
      ouvintesInstalacao.set(evento, lista);
    },
  };

  const registro: RegistroServiceWorker & {
    definirWaiting(w: RegistroServiceWorker['waiting']): void;
    simularUpdateInstalled(): void;
  } = {
    waiting: opcoes?.waiting ?? null,
    installing: null,
    addEventListener(evento, ouvinte) {
      const lista = ouvintesRegistro.get(evento) ?? [];
      lista.push(ouvinte);
      ouvintesRegistro.set(evento, lista);
    },
    definirWaiting(w) {
      (this as { waiting: RegistroServiceWorker['waiting'] }).waiting = w;
    },
    simularUpdateInstalled() {
      (this as { installing: RegistroServiceWorker['installing'] }).installing = installing;
      for (const fn of ouvintesRegistro.get('updatefound') ?? []) fn();
      state = 'installed';
      for (const fn of ouvintesInstalacao.get('statechange') ?? []) fn();
    },
  };

  const register = vi.fn<ContainerServiceWorker['register']>(async () => {
    if (opcoes?.falharRegistro) throw new Error('falha sw');
    return registro;
  });

  const serviceWorker: ContainerServiceWorker & { simularControllerChange(): void } = {
    controller: opcoes?.controller === undefined ? {} : opcoes.controller,
    register,
    addEventListener(evento, ouvinte) {
      const lista = ouvintesSw.get(evento) ?? [];
      lista.push(ouvinte);
      ouvintesSw.set(evento, lista);
    },
    simularControllerChange() {
      for (const fn of ouvintesSw.get('controllerchange') ?? []) fn();
    },
  };

  return { serviceWorker, registro, register };
}

afterEach(() => {
  redefinirPwaParaTeste();
});

describe('pwa (F9-T04)', () => {
  it('só registra em produção, fora do emulador e com suporte a Service Worker', async () => {
    const { serviceWorker, register } = criarServiceWorkerFalso();

    expect(deveRegistrarPwa({ producao: false, emulador: false, serviceWorker })).toBe(false);
    expect(deveRegistrarPwa({ producao: true, emulador: true, serviceWorker })).toBe(false);
    expect(deveRegistrarPwa({ producao: true, emulador: false, serviceWorker: undefined })).toBe(false);
    expect(deveRegistrarPwa({ producao: true, emulador: false, serviceWorker })).toBe(true);

    expect(await iniciarPwa({ producao: false, emulador: false, serviceWorker })).toBe(false);
    expect(await iniciarPwa({ producao: true, emulador: true, serviceWorker })).toBe(false);
    expect(await iniciarPwa({ producao: true, emulador: false, serviceWorker: undefined })).toBe(false);
    expect(register).not.toHaveBeenCalled();

    // Em ambiente de teste (não é produção), retorna false sem registrar.
    expect(await iniciarPwa()).toBe(false);
  });

  it('observa atualizacaoDisponivel em updatefound e aplica atualização com SKIP_WAITING', async () => {
    const { serviceWorker, registro, register } = criarServiceWorkerFalso();
    const recarregar = vi.fn<() => void>();
    const ouvinte = vi.fn<(atualizacaoDisponivel: boolean) => void>();
    const cancelar = observarAtualizacaoPwa(ouvinte);

    expect(atualizacaoDisponivel()).toBe(false);

    const registrado = await iniciarPwa({
      producao: true,
      emulador: false,
      serviceWorker,
      recarregar,
    });

    expect(registrado).toBe(true);
    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' });
    expect(atualizacaoDisponivel()).toBe(false);

    const postMessage = vi.fn<(mensagem: { readonly type: 'SKIP_WAITING' }) => void>();
    registro.definirWaiting({ postMessage });
    registro.simularUpdateInstalled();

    expect(atualizacaoDisponivel()).toBe(true);
    expect(ouvinte).toHaveBeenCalledWith(true);

    await aplicarAtualizacao();
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(atualizacaoDisponivel()).toBe(false);
    expect(ouvinte).toHaveBeenLastCalledWith(false);

    serviceWorker.simularControllerChange();
    serviceWorker.simularControllerChange();
    expect(recarregar).toHaveBeenCalledTimes(1);

    cancelar();
    registro.simularUpdateInstalled();
    expect(ouvinte).toHaveBeenCalledTimes(2);
  });

  it('detecta worker já em espera ao iniciar e trata falha de registro', async () => {
    const esperando = { postMessage: vi.fn<(mensagem: { readonly type: 'SKIP_WAITING' }) => void>() };
    const { serviceWorker } = criarServiceWorkerFalso({ waiting: esperando });

    expect(await iniciarPwa({ producao: true, emulador: false, serviceWorker })).toBe(true);
    expect(atualizacaoDisponivel()).toBe(true);

    redefinirPwaParaTeste();

    const falha = criarServiceWorkerFalso({ falharRegistro: true });
    expect(await iniciarPwa({ producao: true, emulador: false, serviceWorker: falha.serviceWorker })).toBe(false);
    expect(atualizacaoDisponivel()).toBe(false);
  });

  it('aplicarAtualizacao sem registro prévio é seguro', async () => {
    await expect(aplicarAtualizacao()).resolves.toBeUndefined();
    expect(atualizacaoDisponivel()).toBe(false);
  });
});
