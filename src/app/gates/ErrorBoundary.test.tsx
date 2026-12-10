// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ErrorBoundary } from './ErrorBoundary';

let quebrar = true;
function Tela() {
  if (quebrar) throw new Error('falhou');
  return <div>tela ok</div>;
}

afterEach(cleanup);

describe('ErrorBoundary (F4-T03.c)', () => {
  it('a seção que quebra mostra o aviso; a vizinha continua; "Tentar de novo" volta a renderizar', () => {
    const erroNoConsole = vi.spyOn(console, 'error').mockImplementation(() => {});
    quebrar = true;
    render(
      <>
        <ErrorBoundary secao="Vendas">
          <Tela />
        </ErrorBoundary>
        <ErrorBoundary secao="PDV">
          <div>pdv ok</div>
        </ErrorBoundary>
      </>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Algo deu errado na tela Vendas.');
    expect(screen.getByText('pdv ok')).toBeTruthy();
    expect(erroNoConsole).toHaveBeenCalledWith('Erro na seção Vendas:', expect.any(Error), expect.anything());
    quebrar = false;
    act(() => screen.getByText('Tentar de novo').click());
    expect(screen.getByText('tela ok')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    erroNoConsole.mockRestore();
  });
});
