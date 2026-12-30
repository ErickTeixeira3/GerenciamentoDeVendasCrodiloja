// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { Component, type ComponentType, type ReactNode, Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { refazerCargasQueFalharam, telaSobDemanda } from './telaSobDemanda';

class Captura extends Component<{ readonly children: ReactNode }, { readonly erro: boolean }> {
  override state = { erro: false };
  static getDerivedStateFromError() {
    return { erro: true };
  }
  override render() {
    return this.state.erro ? <p>falhou</p> : this.props.children;
  }
}

const montar = (Tela: ComponentType<{ readonly nome: string }>) =>
  render(
    <Captura>
      <Suspense fallback={<p>carregando</p>}>
        <Tela nome="Vendas" />
      </Suspense>
    </Captura>,
  );

const pronta = () => Promise.resolve({ default: ({ nome }: { readonly nome: string }) => <p>tela {nome}</p> });

afterEach(() => {
  cleanup();
  refazerCargasQueFalharam();
  vi.restoreAllMocks();
});

describe('telaSobDemanda (F15-T05.d, AF-67)', () => {
  it('baixa a tela uma vez e passa as propriedades', async () => {
    const carregar = vi.fn<typeof pronta>(pronta);
    const Tela = telaSobDemanda(carregar);
    montar(Tela);
    expect(await screen.findByText('tela Vendas')).toBeTruthy();
    refazerCargasQueFalharam();
    cleanup();
    montar(Tela);
    expect(await screen.findByText('tela Vendas')).toBeTruthy();
    expect(carregar).toHaveBeenCalledOnce();
  });

  it('a carga que falhou não se repete sozinha; depois de `refazerCargasQueFalharam`, a tela é baixada de novo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const carregar = vi.fn<typeof pronta>(pronta).mockRejectedValueOnce(new Error('sem o arquivo'));
    const Tela = telaSobDemanda(carregar);
    montar(Tela);
    expect(await screen.findByText('falhou')).toBeTruthy();
    cleanup();
    montar(Tela);
    expect(await screen.findByText('falhou')).toBeTruthy();
    expect(carregar).toHaveBeenCalledOnce();

    cleanup();
    refazerCargasQueFalharam();
    montar(Tela);
    expect(await screen.findByText('tela Vendas')).toBeTruthy();
    expect(carregar).toHaveBeenCalledTimes(2);
  });
});
