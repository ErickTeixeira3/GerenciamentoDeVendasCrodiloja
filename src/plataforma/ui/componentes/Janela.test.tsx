// @vitest-environment jsdom
// Janela (F15-T03.b; DoD-20): o nome e a descrição vêm do cabeçalho, e cada jeito de fechar pode ser desligado.
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { Janela } from './Janela';

afterEach(cleanup);

it('o título dá o nome ao diálogo, o subtítulo o descreve, e o ícone é decorativo', async () => {
  render(
    <Janela
      aoFechar={vi.fn<() => void>()}
      titulo="Depósitos"
      subtitulo="Onde fica o estoque"
      icone={<svg data-testid="icone" />}
    >
      <p>conteúdo</p>
    </Janela>,
  );
  const janela = screen.getByRole('dialog', { name: 'Depósitos', description: 'Onde fica o estoque' });
  expect(janela).toContainElement(screen.getByText('conteúdo'));
  expect(screen.getByRole('heading', { level: 2, name: 'Depósitos' })).toBeInTheDocument();
  expect(screen.getByTestId('icone').parentElement).toHaveAttribute('aria-hidden', 'true');
  expect(await violacoesGraves()).toEqual([]);
});

it('fecha pelo botão, pelo ESC e pelo fundo', async () => {
  const aoFechar = vi.fn<() => void>();
  render(
    <Janela aoFechar={aoFechar} titulo="Equipe">
      <input aria-label="Nome" />
    </Janela>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('dialog').parentElement!);
  expect(aoFechar).toHaveBeenCalledTimes(3);
});

it('num formulário, só fecha pelo botão; desligado, nem por ele; fechada, não aparece', async () => {
  const aoFechar = vi.fn<() => void>();
  const janela = (props: { aberta?: boolean; fecharDesligado?: boolean }) => (
    <Janela aoFechar={aoFechar} titulo="Editar" fecharNoEsc={false} fecharNoFundo={false} {...props}>
      <input aria-label="Nome" />
    </Janela>
  );
  const { rerender } = render(janela({ fecharDesligado: true }));
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('dialog').parentElement!);
  await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
  expect(aoFechar).not.toHaveBeenCalled();
  rerender(janela({ aberta: false }));
  expect(screen.queryByRole('dialog')).toBeNull();
});
