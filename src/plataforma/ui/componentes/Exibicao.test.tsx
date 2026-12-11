// @vitest-environment jsdom
// Badge, KpiCard e EmptyState (F5-T02.b; DoD-20).
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { Badge } from './Badge';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { KpiCard } from './KpiCard';

afterEach(cleanup);

describe('Badge', () => {
  it('mostra o texto com a variante e o tamanho', async () => {
    render(
      <Badge variante="primaria" tamanho="pequeno" destaque title="Categoria">
        Chaveiros
      </Badge>,
    );
    const etiqueta = screen.getByTitle('Categoria');
    expect(etiqueta).toHaveTextContent('Chaveiros');
    expect(etiqueta.className).toMatch(/primaria/);
    expect(etiqueta.className).toMatch(/pequeno/);
    expect(etiqueta.className).toMatch(/destaque/);
    expect(await violacoesGraves()).toEqual([]);
  });
});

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

describe('EmptyState', () => {
  it('mostra título, explicação e ação, num cartão', async () => {
    const { container } = render(
      <EmptyState
        icone={<svg />}
        titulo="Nenhum produto encontrado com os filtros selecionados"
        descricao="Tente buscar por outro termo ou limpe os filtros."
        acao={<Button variante="contorno">Limpar filtros</Button>}
      />,
    );
    expect(screen.getByRole('heading', { name: /Nenhum produto encontrado/ })).toBeTruthy();
    expect(screen.getByText(/Tente buscar/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Limpar filtros' })).toBeTruthy();
    expect((container.firstChild as HTMLElement).className).toMatch(/cartao/);
    expect(await violacoesGraves()).toEqual([]);
  });

  it('solto, só com o título', () => {
    const { container } = render(<EmptyState titulo="Nada aqui" cartao={false} />);
    expect((container.firstChild as HTMLElement).className).not.toMatch(/cartao/);
    expect(container.querySelector('p')).toBeNull();
  });
});
