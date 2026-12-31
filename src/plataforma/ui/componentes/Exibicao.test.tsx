// @vitest-environment jsdom
// KpiCard (F5-T02.b; DoD-20) e o AvisoDeFalha (F14-T05).
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { AvisoDeFalha } from './AvisoDeFalha';
import { KpiCard } from './KpiCard';

afterEach(cleanup);

describe('KpiCard', () => {
  it('mostra rótulo e valor; o ícone é decorativo', async () => {
    const { container } = render(
      <KpiCard rotulo="REGRAS CONFIGURADAS" valor={3} icone={<svg />} tom="verde" detalhe={<small>ativas</small>} />,
    );
    expect(screen.getByText('REGRAS CONFIGURADAS')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('ativas')).toBeTruthy();
    expect(container.querySelector('[aria-hidden="true"]')?.className).toMatch(/verde/);
    expect(await violacoesGraves()).toEqual([]);
  });
});

describe('AvisoDeFalha (F14-T05)', () => {
  it('mostra o texto como alerta, e "Tentar de novo" chama a nova tentativa', async () => {
    const tentar = vi.fn<() => void>();
    render(<AvisoDeFalha texto="Não foi possível carregar: sem rede" aoTentarDeNovo={tentar} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar: sem rede');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(tentar).toHaveBeenCalledTimes(1);
    expect(await violacoesGraves()).toEqual([]);
  });
});
