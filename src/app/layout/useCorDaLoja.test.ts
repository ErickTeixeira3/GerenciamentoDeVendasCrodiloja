// @vitest-environment jsdom
// A cor da loja no shell (F14-T06; D-53): aplicada enquanto a loja está aberta e de volta à padrão ao sair.
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useCorDaLoja } from './useCorDaLoja';

afterEach(cleanup);

describe('useCorDaLoja (D-53)', () => {
  it('põe a cor da loja no data-cor, cai na padrão quando ela não existe e volta à padrão ao sair da loja', () => {
    const raiz = document.createElement('html');
    raiz.dataset['cor'] = 'outra';
    const { rerender, unmount } = renderHook(({ cor }: { readonly cor: string | null }) => useCorDaLoja(cor, raiz), {
      initialProps: { cor: 'padrao' as string | null },
    });
    expect(raiz.dataset['cor']).toBe('padrao');

    rerender({ cor: 'roxo-que-saiu' });
    expect(raiz.dataset['cor']).toBe('padrao');

    raiz.dataset['cor'] = 'sujo';
    rerender({ cor: null });
    expect(raiz.dataset['cor']).toBe('padrao');

    raiz.dataset['cor'] = 'sujo';
    unmount();
    expect(raiz.dataset['cor']).toBe('padrao');
  });

  it('usa a raiz do documento por padrão', () => {
    delete document.documentElement.dataset['cor'];
    renderHook(() => useCorDaLoja('padrao'));
    expect(document.documentElement.dataset['cor']).toBe('padrao');
  });
});
