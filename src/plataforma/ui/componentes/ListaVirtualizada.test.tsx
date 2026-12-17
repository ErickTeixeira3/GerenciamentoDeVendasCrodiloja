// @vitest-environment jsdom
// ListaVirtualizada (F9-T06): preserva o DOM abaixo do limiar e virtualiza listas grandes.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { LIMITE_VIRTUALIZACAO, ListaVirtualizada } from './ListaVirtualizada';

afterEach(cleanup);

const criarItens = (quantidade: number) => Array.from({ length: quantidade }, (_, i) => ({ id: i, nome: `Item ${i}` }));

describe('ListaVirtualizada', () => {
  it('renderiza todos os itens normalmente quando há menos de LIMITE_VIRTUALIZACAO itens', () => {
    const itens = criarItens(LIMITE_VIRTUALIZACAO - 1);
    const { container } = render(
      <ListaVirtualizada
        itens={itens}
        className="minha-lista"
        renderizarItem={(item) => (
          <div key={item.id} data-testid="item">
            {item.nome}
          </div>
        )}
      />,
    );

    const renderizados = screen.getAllByTestId('item');
    expect(renderizados).toHaveLength(LIMITE_VIRTUALIZACAO - 1);
    expect(screen.getByText('Item 0')).toBeInTheDocument();
    expect(screen.getByText(`Item ${LIMITE_VIRTUALIZACAO - 2}`)).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('minha-lista');
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--altura-topo')).toBe('');
  });

  it('virtualiza 500 itens renderizando apenas uma janela limitada e atualiza no scroll', () => {
    const itens = criarItens(500);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });
    Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });

    const { container } = render(
      <div style={{ overflowY: 'auto', height: '400px' }} data-testid="rolavel">
        <ListaVirtualizada
          itens={itens}
          alturaEstimada={50}
          renderizarItem={(item) => (
            <div key={item.id} data-testid="item">
              {item.nome}
            </div>
          )}
        />
      </div>,
    );

    const iniciais = screen.getAllByTestId('item');
    // 400 / 50 = 8 visíveis + overscan 10 = 18 itens
    expect(iniciais.length).toBeLessThan(30);
    expect(screen.getByText('Item 0')).toBeInTheDocument();
    expect(screen.queryByText('Item 499')).toBeNull();

    const listaEl = container.querySelector('[style*="--altura-base"]') as HTMLElement;
    expect(listaEl).not.toBeNull();
    expect(listaEl.style.getPropertyValue('--altura-topo')).toBe('0px');
    expect(listaEl.style.getPropertyValue('--altura-base')).toBe(`${(500 - iniciais.length) * 50}px`);

    const rolavel = screen.getByTestId('rolavel');
    Object.defineProperty(rolavel, 'clientHeight', { configurable: true, value: 400 });
    Object.defineProperty(rolavel, 'scrollTop', { configurable: true, writable: true, value: 10_000 });

    act(() => {
      fireEvent.scroll(rolavel);
    });

    // scrollTop 10.000 / 50 = 200 -> janela [190, 218)
    expect(screen.queryByText('Item 0')).toBeNull();
    expect(screen.getByText('Item 200')).toBeInTheDocument();
    expect(screen.getAllByTestId('item').length).toBeLessThan(35);
    expect(listaEl.style.getPropertyValue('--altura-topo')).toBe(`${190 * 50}px`);
  });
});
