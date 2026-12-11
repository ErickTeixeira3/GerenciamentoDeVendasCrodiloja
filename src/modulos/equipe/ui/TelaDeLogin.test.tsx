// @vitest-environment jsdom
// Tela de login (F5-T02.d; SHELL-23, SHELL-25; DoD-20): os campos com nome, mostrar e ocultar a senha (com nome e
// estado), "Entrando..." com o botão travado e o erro anunciado.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { violacoesGraves } from '../../../../tests/suporte/axe';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { erroApp, falha, type Result } from '@plataforma/dominio/erros';
import { TelaDeLogin } from './TelaDeLogin';

afterEach(cleanup);

const MARCA = { nome: 'Crodiloja', descricao: 'Sistema de vendas', logo: '/logo.svg' };

function montar(entrar: (email: string, senha: string) => Promise<Result<ContaLogada>>) {
  render(
    <TelaDeLogin entrar={entrar} versao="v1.0.0+abc1234" tema="light" alternarTema={() => undefined} marca={MARCA} />,
  );
}

describe('TelaDeLogin', () => {
  it('[SHELL-25] mostra e oculta a senha pelo botão com nome e estado', async () => {
    montar(() => new Promise(() => undefined));
    const senha = screen.getByLabelText('Senha');
    expect(senha).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(senha).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute('aria-pressed', 'true');
    expect(await violacoesGraves()).toEqual([]);
  });

  it('[SHELL-23, SHELL-25] sem os campos, avisa; entrando, trava o botão; o erro é anunciado', async () => {
    let responder: (r: Result<ContaLogada>) => void = () => undefined;
    const entrar = vi.fn<(email: string, senha: string) => Promise<Result<ContaLogada>>>(
      () =>
        new Promise((resolver) => {
          responder = resolver;
        }),
    );
    montar(entrar);
    fireEvent.submit(screen.getByRole('button', { name: /Entrar no Sistema/ }).closest('form')!);
    expect(screen.getByRole('alert')).toHaveTextContent('Por favor, preencha o e-mail e a senha.');

    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: ' a@b.c ' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'x' } });
    fireEvent.submit(screen.getByRole('button', { name: /Entrar no Sistema/ }).closest('form')!);
    expect(entrar).toHaveBeenCalledWith('a@b.c', 'x');
    expect(screen.getByRole('button', { name: 'Entrando...' })).toBeDisabled();

    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => {
      responder(falha(erroApp('login.credenciaisInvalidas')));
      await Promise.resolve();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(screen.getByRole('button', { name: /Entrar no Sistema/ })).toBeEnabled();
  });
});
