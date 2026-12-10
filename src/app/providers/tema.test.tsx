// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { CHAVE_DO_TEMA, lerTemaSalvo, useTema } from './tema';
import { TemaProvider } from './TemaProvider';

function Botao() {
  const { tema, alternar } = useTema();
  return <button onClick={alternar}>{tema}</button>;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('tema (F4-T03.b)', () => {
  it('claro por padrão; só "dark" guardado vira escuro (SHELL-06)', () => {
    expect(lerTemaSalvo({ getItem: () => null })).toBe('light');
    expect(lerTemaSalvo({ getItem: () => 'dark' })).toBe('dark');
    expect(lerTemaSalvo({ getItem: () => 'azul' })).toBe('light');
  });

  it('aplica no <html>, alterna e guarda no aparelho (SHELL-07)', () => {
    localStorage.setItem(CHAVE_DO_TEMA, 'dark');
    render(
      <TemaProvider>
        <Botao />
      </TemaProvider>,
    );
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    act(() => screen.getByText('dark').click());
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(CHAVE_DO_TEMA)).toBe('light');
  });

  it('fora do provider, erro claro', () => {
    expect(() => render(<Botao />)).toThrow('useTema fora do TemaProvider');
  });
});
