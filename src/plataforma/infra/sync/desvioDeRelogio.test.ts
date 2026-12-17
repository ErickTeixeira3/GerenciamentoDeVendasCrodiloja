import { describe, expect, it, vi } from 'vitest';

import { buscarDataDoServidorPorHead, conferirDesvioDeRelogio } from './desvioDeRelogio';

describe('desvioDeRelogio (F9-T05)', () => {
  it('lê o cabeçalho HTTP Date via HEAD sem cache', async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(
        new Response(null, {
          status: 200,
          headers: { Date: 'Thu, 17 Dec 2026 12:00:00 GMT' },
        }),
      ),
    );
    const data = await buscarDataDoServidorPorHead(fetchMock);
    expect(fetchMock).toHaveBeenCalledWith('/tema-inicial.js', { method: 'HEAD', cache: 'no-store' });
    expect(data?.toISOString()).toBe('2026-12-17T12:00:00.000Z');
  });

  it('devolve null quando a rede falha ou falta o cabeçalho Date', async () => {
    const semData = vi.fn<typeof fetch>(() => Promise.resolve(new Response(null, { status: 200 })));
    expect(await buscarDataDoServidorPorHead(semData)).toBeNull();

    const erroRede = vi.fn<typeof fetch>(() => Promise.reject(new Error('offline')));
    expect(await buscarDataDoServidorPorHead(erroRede)).toBeNull();
  });

  it('calcula se o relógio está desajustado (> 5 minutos)', async () => {
    const servidor = new Date('2026-12-17T12:00:00.000Z');
    const rOk = await conferirDesvioDeRelogio(
      () => Promise.resolve(servidor),
      () => new Date('2026-12-17T12:01:00.000Z'),
    );
    expect(rOk).toEqual({ desajustado: false, desvioMs: 60_000 });

    const rDesajustado = await conferirDesvioDeRelogio(
      () => Promise.resolve(servidor),
      () => new Date('2026-12-17T12:07:00.000Z'),
    );
    expect(rDesajustado).toEqual({ desajustado: true, desvioMs: 420_000 });
  });
});
