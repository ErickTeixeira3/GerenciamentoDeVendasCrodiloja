// @vitest-environment jsdom
// Button e Spinner (F5-T02.b; DoD-20).
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { Button } from './Button';
import { Spinner } from './Spinner';

afterEach(cleanup);

describe('Button', () => {
  it('é do tipo button por padrão, aplica a variante e clica', async () => {
    const clicar = vi.fn<() => void>();
    render(
      <Button variante="secundaria" tamanho="pequeno" pilula onClick={clicar}>
        Pausar
      </Button>,
    );
    const botao = screen.getByRole('button', { name: 'Pausar' });
    expect(botao).toHaveAttribute('type', 'button');
    expect(botao.className).toMatch(/secundaria/);
    expect(botao.className).toMatch(/pilula/);
    fireEvent.click(botao);
    expect(clicar).toHaveBeenCalledOnce();
    expect(await violacoesGraves()).toEqual([]);
  });

  it('carregando: travado, ocupado e com o indicador no lugar do ícone', () => {
    const clicar = vi.fn<() => void>();
    render(
      <Button carregando icone={<span data-testid="icone" />} onClick={clicar} type="submit" larguraTotal>
        Salvar
      </Button>,
    );
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAttribute('aria-busy', 'true');
    expect(botao).toHaveAttribute('type', 'submit');
    expect(screen.queryByTestId('icone')).toBeNull();
    fireEvent.click(botao);
    expect(clicar).not.toHaveBeenCalled();
  });

  it('desabilitado sem carregar não fica ocupado', () => {
    render(<Button disabled>Ok</Button>);
    expect(screen.getByRole('button', { name: 'Ok' })).not.toHaveAttribute('aria-busy');
  });
});

describe('Spinner', () => {
  it('com rótulo é anunciado; sem rótulo é decorativo', async () => {
    const { container } = render(
      <>
        <Spinner rotulo="Carregando" />
        <Spinner tamanho={12} className="x" />
      </>,
    );
    expect(screen.getByRole('status', { name: 'Carregando' })).toBeTruthy();
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2);
    expect(await violacoesGraves()).toEqual([]);
  });
});
