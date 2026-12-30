// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ErrorBoundary } from './ErrorBoundary';
import { telaSobDemanda } from '@plataforma/ui/carga/telaSobDemanda';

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

  it('"Tentar de novo" baixa outra vez a tela que não carregou (F15-T05.d, AF-67)', async () => {
    const erroNoConsole = vi.spyOn(console, 'error').mockImplementation(() => {});
    const carregar = vi
      .fn<() => Promise<{ default: () => React.JSX.Element }>>(async () => ({ default: () => <div>histórico</div> }))
      .mockRejectedValueOnce(new Error('sem o arquivo'));
    const Historico = telaSobDemanda(carregar);
    render(
      <ErrorBoundary secao="Vendas">
        <Suspense fallback="carregando">
          <Historico />
        </Suspense>
      </ErrorBoundary>,
    );
    const tentar = await screen.findByText('Tentar de novo');
    act(() => tentar.click());
    expect(await screen.findByText('histórico')).toBeTruthy();
    expect(carregar).toHaveBeenCalledTimes(2);
    erroNoConsole.mockRestore();
  });
});
