// @vitest-environment jsdom
// As leituras de uma tela de gestão (F14-T05, AF-51).
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { erroApp, falha, sucesso, type Result } from '../../dominio/erros';
import { juntarLeituras, useLeituras, type Leituras } from './useLeituras';

afterEach(cleanup);

interface Listas {
  readonly a: readonly string[];
  readonly b: readonly string[];
}
const VAZIAS: Listas = { a: [], b: [] };
const SEM_REDE = 'Falha de conexão. Verifique sua internet.';

describe('juntarLeituras', () => {
  it('a leitura que chegou entra; a que falhou mantém o anterior e a primeira dá o motivo', () => {
    const anteriores: Listas = { a: ['a0'], b: ['b0'] };
    expect(juntarLeituras(anteriores, { a: sucesso(['a1']), b: sucesso(['b1']) })).toEqual({
      dados: { a: ['a1'], b: ['b1'] },
      erro: null,
    });
    expect(
      juntarLeituras(anteriores, { a: falha(erroApp('rede.indisponivel')), b: falha(erroApp('acesso.negado')) }),
    ).toEqual({ dados: anteriores, erro: SEM_REDE });
    expect(juntarLeituras(anteriores, { a: sucesso(['a1']), b: falha(erroApp('rede.indisponivel')) })).toEqual({
      dados: { a: ['a1'], b: ['b0'] },
      erro: SEM_REDE,
    });
  });
});

describe('useLeituras', () => {
  it('lê ao abrir, mostra o motivo da falha e "recarregar" lê de novo e limpa o motivo', async () => {
    const respostas: Leituras<Listas>[] = [
      { a: sucesso(['a1']), b: falha(erroApp('rede.indisponivel')) },
      { a: sucesso(['a2']), b: sucesso(['b2']) },
    ];
    const ler = vi.fn<() => Promise<Leituras<Listas>>>(() => Promise.resolve(respostas.shift()!));
    const { result } = renderHook(() => useLeituras<Listas>(ler, VAZIAS));
    expect(result.current.carregando).toBe(true);
    expect(result.current.dados).toEqual(VAZIAS);

    await waitFor(() => expect(result.current.carregando).toBe(false));
    expect(result.current.dados).toEqual({ a: ['a1'], b: [] });
    expect(result.current.erro).toBe(SEM_REDE);
    const primeira = result.current.lidasEm;

    await act(() => result.current.recarregar());
    expect(ler).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ dados: { a: ['a2'], b: ['b2'] }, erro: null, carregando: false });
    expect(result.current.lidasEm.getTime()).toBeGreaterThanOrEqual(primeira.getTime());
  });

  it('a resposta que chega depois de fechar a tela não é aplicada', async () => {
    let responder: (lidas: Leituras<Listas>) => void = () => {};
    const ler = vi.fn<() => Promise<Leituras<Listas>>>(
      () =>
        new Promise((r) => {
          responder = r;
        }),
    );
    const { result, unmount } = renderHook(() => useLeituras<Listas>(ler, VAZIAS));
    unmount();
    const lida: Result<readonly string[]> = sucesso(['tarde']);
    await act(async () => responder({ a: lida, b: lida }));
    expect(result.current.dados).toEqual(VAZIAS);
  });
});
