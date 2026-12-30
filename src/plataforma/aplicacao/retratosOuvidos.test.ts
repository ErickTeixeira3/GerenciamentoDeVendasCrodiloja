import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { criarRetratosOuvidos } from './retratosOuvidos';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('retratos das consultas ouvidas (F15-T05.c; AF-62, AF-63)', () => {
  it('ninguém ouve a consulta: null, sem esperar', async () => {
    expect(await criarRetratosOuvidos<number>().ler('a', { esperaMs: 1000 })).toBeNull();
  });

  it('espera o retrato em dia com o servidor; o do aparelho só serve a quem o aceita', async () => {
    const retratos = criarRetratosOuvidos<number>();
    const consulta = retratos.abrir('a');
    const emDia = retratos.ler('a', { esperaMs: 1000 });
    const qualquer = retratos.ler('a', { esperaMs: 1000, doAparelho: true });
    consulta.entregar(1, false);
    expect(await qualquer).toEqual({ valor: 1, sincronizado: false });
    expect(await retratos.ler('a', { esperaMs: 0, doAparelho: true })).toEqual({ valor: 1, sincronizado: false });
    consulta.entregar(2, true);
    expect(await emDia).toEqual({ valor: 2, sincronizado: true });
    expect(await retratos.ler('a', { esperaMs: 1000 })).toEqual({ valor: 2, sincronizado: true });
    // A rede caiu: o último retrato não está mais em dia.
    consulta.entregar(3, false);
    const depois = retratos.ler('a', { esperaMs: 1000 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(await depois).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('fechar libera quem espera; fechar a consulta antiga não apaga a nova com a mesma chave', async () => {
    const retratos = criarRetratosOuvidos<number>();
    const antiga = retratos.abrir('a');
    const esperando = retratos.ler('a', { esperaMs: 1000 });
    const nova = retratos.abrir('a');
    antiga.fechar();
    expect(await esperando).toBeNull();
    nova.entregar(5, true);
    expect(await retratos.ler('a', { esperaMs: 0 })).toEqual({ valor: 5, sincronizado: true });
    nova.fechar();
    expect(await retratos.ler('a', { esperaMs: 0 })).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
