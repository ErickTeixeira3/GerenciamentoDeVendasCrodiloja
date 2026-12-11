import { describe, expect, it, vi } from 'vitest';

import { CHAVE_DA_RECARGA, comRecarga, type AmbienteDaRecarga } from './recarga';

function ambiente(online = true, versao = '1.0.0+abc1234') {
  const guardado = new Map<string, string>();
  const aba = {
    getItem: (c: string) => guardado.get(c) ?? null,
    setItem: (c: string, v: string) => guardado.set(c, v),
  };
  return {
    versao,
    aba: () => aba,
    online: () => online,
    recarregar: vi.fn<() => void>(),
    guardado,
  } satisfies AmbienteDaRecarga & { guardado: Map<string, string> };
}

const falhou = () => Promise.reject(new Error('Failed to fetch dynamically imported module'));

describe('carga sob demanda com uma recarga (F4-T04)', () => {
  it('a carga que dá certo não recarrega', async () => {
    const amb = ambiente();
    expect(await comRecarga(() => Promise.resolve('tela'), amb)()).toBe('tela');
    expect(amb.recarregar).not.toHaveBeenCalled();
  });

  it('a 1ª falha da versão recarrega a página uma vez e a carga não termina', async () => {
    const amb = ambiente();
    const resultado = await Promise.race([comRecarga(falhou, amb)(), Promise.resolve('pendente')]);
    expect(resultado).toBe('pendente');
    expect(amb.recarregar).toHaveBeenCalledOnce();
    expect(amb.guardado.get(CHAVE_DA_RECARGA)).toBe(amb.versao);
  });

  it('na mesma versão, a 2ª falha vai para o ErrorBoundary; numa versão nova, recarrega de novo', async () => {
    const amb = ambiente();
    amb.guardado.set(CHAVE_DA_RECARGA, amb.versao);
    await expect(comRecarga(falhou, amb)()).rejects.toThrow('dynamically imported');
    expect(amb.recarregar).not.toHaveBeenCalled();
    const nova = ambiente(true, '1.0.1+def5678');
    nova.guardado.set(CHAVE_DA_RECARGA, amb.versao);
    void comRecarga(falhou, nova)();
    await vi.waitFor(() => expect(nova.recarregar).toHaveBeenCalledOnce());
  });

  it('sem rede, não recarrega (o app ficaria sem tela)', async () => {
    const amb = ambiente(false);
    await expect(comRecarga(falhou, amb)()).rejects.toThrow('dynamically imported');
    expect(amb.recarregar).not.toHaveBeenCalled();
  });
});
