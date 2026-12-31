// @vitest-environment jsdom
// Spinner (F5-T02.b; DoD-20).
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { Spinner } from './Spinner';

afterEach(cleanup);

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
