// @vitest-environment jsdom
// ConfirmDialog (F5-T02.a; antes ConfirmModal, F4-T03.a). M20: dois `confirmDialog` seguidos, antes de responder o 1º.
// Antes, o 2º substituía o 1º, e a Promise do 1º nunca resolvia.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { confirmDialog } from '../confirmacao/confirmar';
import { ConfirmDialog } from './ConfirmDialog';
import css from './ConfirmDialog.module.css';

afterEach(cleanup);

describe('ConfirmDialog', () => {
  it('[M20 corrigido] dois pedidos simultâneos: um de cada vez, cada um com a própria resposta', async () => {
    render(<ConfirmDialog />);
    let primeiro: Promise<boolean> = Promise.resolve(false);
    let segundo: Promise<boolean> = Promise.resolve(false);
    act(() => {
      primeiro = confirmDialog({ title: 'Primeiro', confirmText: 'Sim' });
      segundo = confirmDialog({ title: 'Segundo', cancelText: 'Não' });
    });
    expect(screen.getByText('Primeiro')).toBeTruthy();
    act(() => fireEvent.click(screen.getByText('Sim')));
    expect(screen.getByText('Segundo')).toBeTruthy();
    act(() => fireEvent.click(screen.getByText('Não')));
    expect(screen.queryByText('Segundo')).toBeNull();
    await expect(primeiro).resolves.toBe(true);
    await expect(segundo).resolves.toBe(false);
  });

  it('é um diálogo com nome e descrição, abre com o foco em confirmar, e o ESC responde não', async () => {
    render(<ConfirmDialog />);
    let resposta: Promise<boolean> = Promise.resolve(true);
    act(() => {
      resposta = confirmDialog({ title: 'Excluir?', message: 'Não tem volta.', confirmText: 'Excluir' });
    });
    const dialogo = screen.getByRole('dialog', { name: 'Excluir?' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(dialogo).toHaveAccessibleDescription('Não tem volta.');
    expect(screen.getByRole('button', { name: 'Excluir' })).toHaveFocus();
    expect(await violacoesGraves()).toEqual([]);
    act(() => fireEvent.keyDown(window, { key: 'Escape' }));
    await expect(resposta).resolves.toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('o fundo e o X respondem não', async () => {
    render(<ConfirmDialog />);
    let a: Promise<boolean> = Promise.resolve(true);
    let b: Promise<boolean> = Promise.resolve(true);
    act(() => {
      a = confirmDialog({ title: 'A' });
      b = confirmDialog({ title: 'B' });
    });
    act(() => fireEvent.click(screen.getByRole('dialog').parentElement!));
    await expect(a).resolves.toBe(false);
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Fechar' })));
    await expect(b).resolves.toBe(false);
  });

  it('sem textos no pedido, usa os padrões, em vermelho', async () => {
    render(<ConfirmDialog />);
    let resposta: Promise<boolean> = Promise.resolve(false);
    act(() => {
      resposta = confirmDialog({});
    });
    expect(screen.getByRole('dialog', { name: 'Confirmação' })).toHaveAccessibleDescription(
      'Tem certeza que deseja prosseguir?',
    );
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
    const confirmar = screen.getByRole('button', { name: 'Confirmar' });
    expect(confirmar).toHaveClass(css.perigo!);
    act(() => fireEvent.click(confirmar));
    await expect(resposta).resolves.toBe(true);

    act(() => void confirmDialog({ danger: false }));
    expect(screen.getByRole('button', { name: 'Confirmar' })).not.toHaveClass(css.perigo!);
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Cancelar' })));
  });
});
