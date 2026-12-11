// @vitest-environment jsdom
// ToggleSwitch, SegmentedControl e Tabs (F5-T02.b; DoD-20).
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { SegmentedControl } from './SegmentedControl';
import { Tabs } from './Tabs';
import { ToggleSwitch } from './ToggleSwitch';

afterEach(cleanup);

describe('ToggleSwitch', () => {
  it('é uma chave com nome e estado; o clique pede o contrário', async () => {
    const mudar = vi.fn<(ligado: boolean) => void>();
    const { rerender } = render(<ToggleSwitch ligado aoMudar={mudar} rotulo="Inativar produto" />);
    const chave = screen.getByRole('switch', { name: 'Inativar produto' });
    expect(chave).toHaveAttribute('aria-checked', 'true');
    expect(chave).toHaveAttribute('title', 'Inativar produto');
    fireEvent.click(chave);
    expect(mudar).toHaveBeenLastCalledWith(false);
    expect(await violacoesGraves()).toEqual([]);

    rerender(<ToggleSwitch ligado={false} aoMudar={mudar} rotulo="Ativar produto" desabilitado />);
    expect(screen.getByRole('switch', { name: 'Ativar produto' })).toBeDisabled();
  });
});

describe('SegmentedControl', () => {
  const opcoes = [
    { valor: 'pct', rotulo: 'Porcentagem (%)' },
    { valor: 'val', rotulo: 'Valor Fixo (R$)', titulo: 'Valor fixo' },
  ] as const;

  it('marca a opção escolhida e avisa a troca; a cor ativa vem por propriedade', async () => {
    const mudar = vi.fn<(valor: 'pct' | 'val') => void>();
    render(
      <SegmentedControl opcoes={opcoes} valor="pct" aoMudar={mudar} rotulo="Tipo de comissão" corAtiva="#16a34a" />,
    );
    const grupo = screen.getByRole('group', { name: 'Tipo de comissão' });
    expect(grupo.style.getPropertyValue('--cor-ativa')).toBe('#16a34a');
    expect(screen.getByRole('button', { name: 'Porcentagem (%)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Valor Fixo (R$)' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Valor Fixo (R$)' }));
    expect(mudar).toHaveBeenLastCalledWith('val');
    expect(await violacoesGraves()).toEqual([]);
  });

  it('sem cor ativa, usa a primária; desabilitado trava as opções', () => {
    render(
      <SegmentedControl
        opcoes={opcoes}
        valor="val"
        aoMudar={vi.fn<(valor: 'pct' | 'val') => void>()}
        rotulo="Tipo"
        variante="separada"
        desabilitado
      />,
    );
    expect(screen.getByRole('group', { name: 'Tipo' }).style.getPropertyValue('--cor-ativa')).toBe('');
    expect(screen.getByRole('button', { name: 'Porcentagem (%)' })).toBeDisabled();
  });
});

describe('Tabs', () => {
  type Id = 'origens' | 'promocoes' | 'pagamentos';
  const abas = [
    { id: 'origens' as Id, rotulo: 'Preços por Origem', contagem: 1 },
    { id: 'promocoes' as Id, rotulo: 'Promoções e Combos', contagem: 0 },
    { id: 'pagamentos' as Id, rotulo: 'Formas de Pagamento' },
  ];

  it('cada aba é um botão (o nome inclui a contagem) e a ativa fica marcada', async () => {
    const mudar = vi.fn<(id: Id) => void>();
    render(<Tabs abas={abas} ativa="origens" aoMudar={mudar} rotulo="Seções de preços" tamanho="grande" />);
    expect(screen.getByRole('group', { name: 'Seções de preços' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Preços por Origem\s*\(?1\)?/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Promoções e Combos\s*\(?0\)?/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    fireEvent.click(screen.getByRole('button', { name: /Formas de Pagamento/ }));
    expect(mudar).toHaveBeenLastCalledWith('pagamentos');
    expect(await violacoesGraves()).toEqual([]);
  });

  it('sublinhado com `ocultarZero` esconde a contagem 0', () => {
    render(
      <Tabs
        abas={abas}
        ativa="promocoes"
        aoMudar={vi.fn<(id: Id) => void>()}
        rotulo="Abas da regra"
        variante="sublinhado"
        ocultarZero
      />,
    );
    expect(screen.getByRole('button', { name: 'Promoções e Combos' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Preços por Origem/ })).toHaveTextContent('Preços por Origem1');
  });
});
