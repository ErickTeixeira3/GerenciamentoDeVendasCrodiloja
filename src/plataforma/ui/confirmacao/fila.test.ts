import { describe, expect, it, vi } from 'vitest';

import { criarFilaDeConfirmacao } from './fila';

describe('fila de confirmações (F4-T03.a)', () => {
  it('[M20 corrigido] dois pedidos simultâneos: cada um recebe a própria resposta, na ordem', async () => {
    const fila = criarFilaDeConfirmacao<string>();
    fila.assinar(() => {});
    const primeiro = fila.pedir('excluir A');
    const segundo = fila.pedir('excluir B');
    expect(fila.atual()?.dados).toBe('excluir A');
    fila.responder(true);
    expect(fila.atual()?.dados).toBe('excluir B');
    fila.responder(false);
    expect(fila.atual()).toBeNull();
    await expect(primeiro).resolves.toBe(true);
    await expect(segundo).resolves.toBe(false);
  });

  it('sem diálogo montado, responde não na hora; responder sem pedido não faz nada', async () => {
    const fila = criarFilaDeConfirmacao<string>();
    expect(fila.temDialogo()).toBe(false);
    await expect(fila.pedir('x')).resolves.toBe(false);
    fila.assinar(() => {});
    expect(fila.temDialogo()).toBe(true);
    fila.responder(true);
    expect(fila.atual()).toBeNull();
  });

  it('avisa quem assina e, quando o último sai, os pendentes recebem não', async () => {
    const fila = criarFilaDeConfirmacao<string>();
    const a = vi.fn<() => void>();
    const b = vi.fn<() => void>();
    const sairA = fila.assinar(a);
    const sairB = fila.assinar(b);
    const pedido = fila.pedir('x');
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    sairA();
    expect(fila.atual()?.dados).toBe('x');
    sairB();
    await expect(pedido).resolves.toBe(false);
    expect(fila.atual()).toBeNull();
    const ids = new Set<number>();
    fila.assinar(() => {});
    void fila.pedir('y');
    void fila.pedir('z');
    ids.add(fila.atual()!.id);
    fila.responder(true);
    ids.add(fila.atual()!.id);
    expect(ids.size).toBe(2);
  });
});
