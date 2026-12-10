// @vitest-environment jsdom
// M20 (F4-T03.a): dois `confirmDialog` seguidos, antes de responder o 1º. Antes, o 2º substituía o 1º, e a Promise do
// 1º nunca resolvia.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import ConfirmModal, { confirmDialog } from './ConfirmModal';

afterEach(cleanup);

describe('ConfirmModal', () => {
  it('[M20 corrigido] dois pedidos simultâneos: um de cada vez, cada um com a própria resposta', async () => {
    render(<ConfirmModal />);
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
});
