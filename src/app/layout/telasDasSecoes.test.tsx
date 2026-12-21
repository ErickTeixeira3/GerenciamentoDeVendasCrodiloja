// @vitest-environment jsdom
// O pré-carregamento das telas (F11-T08, AF-11): depois do login, `precarregarTelas` baixa as telas das seções, das
// abas e dos slots em segundo plano. Uma falha nesse momento não recarrega a página (que pode estar no meio de uma
// venda); a tela que a pessoa abre, se não carregar depois de um deploy, continua recarregando uma vez por versão.
import { render, waitFor } from '@testing-library/react';
import { Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAVE_DA_RECARGA } from '../recarga';

const { carregarSecao, carregarAba, carregarSlot } = vi.hoisted(() => {
  const falhou = () => Promise.reject(new Error('Failed to fetch dynamically imported module'));
  return {
    carregarSecao: vi.fn<() => Promise<never>>(falhou),
    carregarAba: vi.fn<() => Promise<never>>(falhou),
    carregarSlot: vi.fn<() => Promise<never>>(falhou),
  };
});
vi.mock('../modulos.ui', () => ({
  SECOES_DECLARADAS: [{ id: 'vendas', carregarTela: carregarSecao }],
  ABAS_DECLARADAS: new Map([['produtos', [{ secao: 'produtos', sub: 'estoque', carregarTela: carregarAba }]]]),
  MODULOS_DE_UI: [{ contribuicoesDeSlot: [{ slot: 's', contribuicao: {}, precarregar: carregarSlot }] }],
}));

const { precarregarTelas, telaDoModulo } = await import('./telasDasSecoes');

const recarregar = vi.fn<() => void>();
beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('location', { ...window.location, reload: recarregar });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('precarregarTelas (F11-T08, AF-11)', () => {
  it('uma falha ao pré-carregar em segundo plano não recarrega a página', async () => {
    precarregarTelas();
    await waitFor(() => {
      expect(carregarSecao).toHaveBeenCalledOnce();
      expect(carregarAba).toHaveBeenCalledOnce();
      expect(carregarSlot).toHaveBeenCalledOnce();
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(recarregar).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(CHAVE_DA_RECARGA)).toBeNull();
  });

  it('a tela que a pessoa abre e não carrega depois de um deploy recarrega a página uma vez', async () => {
    precarregarTelas();
    const Tela = telaDoModulo('vendas')!;
    render(
      <Suspense fallback="carregando">
        <Tela />
      </Suspense>,
    );
    await waitFor(() => expect(recarregar).toHaveBeenCalledOnce());
    expect(sessionStorage.getItem(CHAVE_DA_RECARGA)).not.toBeNull();
  });
});
