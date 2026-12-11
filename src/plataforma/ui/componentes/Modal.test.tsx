// @vitest-environment jsdom
// Modal (F5-T02.a; DoD-20): portal, diálogo com nome, foco preso, ESC empilhado e foco devolvido.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import { Modal } from './Modal';

afterEach(cleanup);

function DoisModais({ fecharA, fecharB }: { fecharA: () => void; fecharB: () => void }) {
  return (
    <>
      <Modal aberto aoFechar={fecharA} rotulo="A">
        <button type="button">a1</button>
      </Modal>
      <Modal aberto aoFechar={fecharB} rotulo="B">
        <button type="button">b1</button>
      </Modal>
    </>
  );
}

function ComAbrir() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAberto(true)}>
        abrir
      </button>
      <Modal aberto={aberto} aoFechar={() => setAberto(false)} rotulo="Formulário">
        <input aria-label="nome" />
        <button type="button">salvar</button>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('fechado não desenha nada; aberto vai para o body como diálogo modal com nome, sem violação do axe', async () => {
    const { container, rerender } = render(
      <Modal aberto={false} aoFechar={() => undefined} rotulo="Teste">
        <p>conteúdo</p>
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(
      <Modal aberto aoFechar={() => undefined} rotulo="Teste">
        <p>conteúdo</p>
      </Modal>,
    );
    const dialogo = screen.getByRole('dialog', { name: 'Teste' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(container.contains(dialogo)).toBe(false);
    expect(await violacoesGraves()).toEqual([]);
  });

  it('o foco vai para o 1º focável, o Tab dá a volta no painel e, ao fechar, volta para quem abriu', () => {
    render(<ComAbrir />);
    const abrir = screen.getByRole('button', { name: 'abrir' });
    abrir.focus();
    fireEvent.click(abrir);
    const nome = screen.getByRole('textbox', { name: 'nome' });
    const salvar = screen.getByRole('button', { name: 'salvar' });
    expect(nome).toHaveFocus();
    fireEvent.keyDown(nome, { key: 'Tab', shiftKey: true });
    expect(salvar).toHaveFocus();
    fireEvent.keyDown(salvar, { key: 'Tab' });
    expect(nome).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(abrir).toHaveFocus();
  });

  it('ESC empilhado: fecha só o de cima', () => {
    const fecharA = vi.fn<() => void>();
    const fecharB = vi.fn<() => void>();
    render(<DoisModais fecharA={fecharA} fecharB={fecharB} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(fecharB).toHaveBeenCalledTimes(1);
    expect(fecharA).not.toHaveBeenCalled();
  });

  it('sem fecharNoEsc, o ESC não fecha (F5-T04.b)', () => {
    const fechar = vi.fn<() => void>();
    render(
      <Modal aberto aoFechar={fechar} rotulo="X" fecharNoEsc={false}>
        <p>dentro</p>
      </Modal>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(fechar).not.toHaveBeenCalled();
  });

  it('clique no fundo fecha; clique no painel não; sem fecharNoFundo, o fundo não fecha', () => {
    const fechar = vi.fn<() => void>();
    const { rerender } = render(
      <Modal aberto aoFechar={fechar} rotulo="X">
        <p>dentro</p>
      </Modal>,
    );
    fireEvent.click(screen.getByText('dentro'));
    expect(fechar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('dialog').parentElement!);
    expect(fechar).toHaveBeenCalledTimes(1);
    rerender(
      <Modal aberto aoFechar={fechar} rotulo="X" fecharNoFundo={false}>
        <p>dentro</p>
      </Modal>,
    );
    fireEvent.click(screen.getByRole('dialog').parentElement!);
    expect(fechar).toHaveBeenCalledTimes(1);
  });
});
