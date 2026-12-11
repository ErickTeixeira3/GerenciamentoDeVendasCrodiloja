// @vitest-environment jsdom
// Avisos (F5-T02.a; antes ToastContainer): a fachada `toast`, o anúncio ao leitor de tela e o fechar.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { toast } from '../avisos/toast';
import { Toasts } from './Toasts';

afterEach(cleanup);

describe('Toasts', () => {
  it('mostra os avisos (erro como alerta, os outros como status) e o X fecha', async () => {
    render(<Toasts />);
    act(() => {
      toast.success('Salvo!', 0);
      toast.error('Falhou.', 0);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Salvo!');
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou.');
    expect(await violacoesGraves()).toEqual([]);
    act(() => fireEvent.click(screen.getAllByTitle('Fechar')[0]!));
    expect(screen.queryByText('Salvo!')).toBeNull();
    act(() => fireEvent.click(screen.getByTitle('Fechar')));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
