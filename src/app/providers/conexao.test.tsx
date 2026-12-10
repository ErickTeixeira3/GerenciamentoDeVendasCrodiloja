// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useConexao } from './conexao';
import { ConexaoProvider } from './ConexaoProvider';

function Estado() {
  return <span>{useConexao().online ? 'online' : 'offline'}</span>;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('conexão (F4-T03.e)', () => {
  it('segue o navigator.onLine e os eventos online e offline', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    render(
      <ConexaoProvider>
        <Estado />
      </ConexaoProvider>,
    );
    expect(screen.getByText('online')).toBeTruthy();
    onLine.mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event('offline')));
    expect(screen.getByText('offline')).toBeTruthy();
    onLine.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    expect(screen.getByText('online')).toBeTruthy();
  });

  it('fora do provider, erro claro', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Estado />)).toThrow('useConexao fora do ConexaoProvider');
  });
});
