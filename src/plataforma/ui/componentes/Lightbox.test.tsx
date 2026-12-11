// @vitest-environment jsdom
// Lightbox e BottomSheet (F5-T02.c; DoD-20): sobre o Modal, com o X com nome.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { BottomSheet } from './BottomSheet';
import { Lightbox, type FotoAmpliada } from './Lightbox';

afterEach(cleanup);

function Foto() {
  const [foto, setFoto] = useState<FotoAmpliada | null>(null);
  return (
    <>
      <button type="button" onClick={() => setFoto({ url: 'data:image/png;base64,AA==', nome: 'Ímã Lua' })}>
        Ver foto ampliada
      </button>
      <Lightbox foto={foto} aoFechar={() => setFoto(null)} />
    </>
  );
}

describe('Lightbox', () => {
  it('abre a foto com o nome, fecha pelo X, pelo ESC e pelo fundo, e devolve o foco', async () => {
    render(<Foto />);
    const abrir = screen.getByRole('button', { name: 'Ver foto ampliada' });
    abrir.focus();
    fireEvent.click(abrir);
    const dialogo = screen.getByRole('dialog', { name: 'Ímã Lua' });
    expect(screen.getByRole('img', { name: 'Ímã Lua' })).toBeTruthy();
    expect(screen.getByTitle('Ímã Lua')).toHaveTextContent('Ímã Lua');
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(abrir);

    fireEvent.click(abrir);
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(abrir);
    fireEvent.click(screen.getByRole('dialog').parentElement!);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(dialogo.isConnected).toBe(false);
  });
});

describe('BottomSheet', () => {
  it('abre com nome e conteúdo; o X fecha', async () => {
    const fechar = vi.fn<() => void>();
    const { rerender } = render(
      <BottomSheet aberta rotulo="Carrinho" aoFechar={fechar}>
        <p>Itens</p>
      </BottomSheet>,
    );
    expect(screen.getByRole('dialog', { name: 'Carrinho' })).toHaveTextContent('Itens');
    expect(await violacoesGraves()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(fechar).toHaveBeenCalledOnce();
    rerender(
      <BottomSheet aberta={false} rotulo="Carrinho" aoFechar={fechar}>
        <p>Itens</p>
      </BottomSheet>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
