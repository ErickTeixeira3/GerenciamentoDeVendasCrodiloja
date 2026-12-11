import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  waitForPendingWrites: vi.fn<(db: unknown) => Promise<void>>(),
  terminate: vi.fn<(db: unknown) => Promise<void>>(),
  clearIndexedDbPersistence: vi.fn<(db: unknown) => Promise<void>>(),
}));
vi.mock('firebase/firestore', () => sdk);

const { criarCacheDoFirestore } = await import('./cacheDoAparelho');

function cliente() {
  let n = 0;
  let atual: { id: number } | null = null;
  return {
    atual: vi.fn<() => never>(() => (atual ??= { id: ++n }) as never),
    recriar: vi.fn<() => void>(() => {
      atual = null;
    }),
  };
}

describe('cache do Firestore no aparelho (F4-T06.b)', () => {
  beforeEach(() => {
    sdk.waitForPendingWrites.mockReset();
    sdk.terminate.mockReset().mockResolvedValue(undefined);
    sdk.clearIndexedDbPersistence.mockReset().mockResolvedValue(undefined);
  });

  it('esperar os envios: true quando sobem, false quando o prazo acaba ou o SDK falha', async () => {
    const cache = criarCacheDoFirestore(cliente());
    sdk.waitForPendingWrites.mockResolvedValueOnce(undefined);
    expect(await cache.esperarEnvios(1000)).toBe(true);
    sdk.waitForPendingWrites.mockReturnValueOnce(new Promise(() => undefined));
    expect(await cache.esperarEnvios(10)).toBe(false);
    sdk.waitForPendingWrites.mockRejectedValueOnce(new Error('x'));
    expect(await cache.esperarEnvios(1000)).toBe(false);
  });

  it('limpar: encerra, apaga o IndexedDB da instância encerrada e a próxima é nova', async () => {
    const c = cliente();
    const cache = criarCacheDoFirestore(c);
    const antes = c.atual();
    expect(await cache.limpar()).toEqual({ ok: true, valor: undefined });
    expect(sdk.terminate).toHaveBeenCalledWith(antes);
    expect(sdk.clearIndexedDbPersistence).toHaveBeenCalledWith(antes);
    expect(c.atual()).not.toBe(antes);
  });

  it('outra aba usando o cache: aparelho.cacheEmUso; falha ao encerrar: erro inesperado', async () => {
    const c = cliente();
    const cache = criarCacheDoFirestore(c);
    sdk.clearIndexedDbPersistence.mockRejectedValueOnce({ code: 'failed-precondition' });
    expect(await cache.limpar()).toMatchObject({ ok: false, erro: { codigo: 'aparelho.cacheEmUso' } });
    expect(c.recriar).toHaveBeenCalledOnce();
    sdk.clearIndexedDbPersistence.mockRejectedValueOnce(new Error('outro'));
    expect(await cache.limpar()).toMatchObject({ ok: false, erro: { codigo: 'erro.inesperado' } });
    sdk.terminate.mockRejectedValueOnce(new Error('não encerrou'));
    expect(await cache.limpar()).toMatchObject({ ok: false, erro: { codigo: 'erro.inesperado' } });
    expect(c.recriar).toHaveBeenCalledTimes(2);
  });
});
