// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Autenticacao } from '@plataforma/aplicacao/autenticacao';
import { sucesso } from '@plataforma/dominio/erros';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';

import type { AceiteDeConvitePublico } from '../aplicacao/equipe';
import { TelaDeConvite } from './TelaDeConvite';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TelaDeConvite (F8-T11)', () => {
  it('valida força da senha, cria conta e aceita o convite', async () => {
    const user = userEvent.setup();
    const aoConcluir = vi.fn<() => void>();
    const aceitarConvite = vi.fn<AceiteDeConvitePublico['aceitarConvite']>(async () => sucesso(undefined));
    const auth = criarAutenticacaoEmMemoria([]);
    const aceite: AceiteDeConvitePublico = {
      lerConvite: async () =>
        sucesso({
          id: 'conv-1',
          empresaId: 'crodiloja',
          email: 'novo@teste.local',
          papelEmpresa: null,
          lojas: { principal: 'vendedor' },
          situacao: 'pendente',
          expiraEm: new Date(Date.now() + 86_400_000),
          versao: 1,
        }),
      aceitarConvite,
    };

    render(
      <TelaDeConvite
        empresaId="crodiloja"
        conviteId="conv-1"
        conta={null}
        autenticacao={auth}
        aceite={aceite}
        aoConcluir={aoConcluir}
        aoIrParaLogin={() => undefined}
      />,
    );

    await user.type(screen.getByLabelText('Seu nome'), 'Lucas');
    await user.type(screen.getByLabelText('E-mail'), 'novo@teste.local');
    await user.type(screen.getByLabelText('Senha'), 'fraca');
    await user.click(screen.getByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/8 caracteres/);

    await user.clear(screen.getByLabelText('Senha'));
    await user.type(screen.getByLabelText('Senha'), 'Senha123');
    await user.click(screen.getByRole('button', { name: 'Aceitar convite' }));

    expect(aceitarConvite).toHaveBeenCalledTimes(1);
    expect(aoConcluir).toHaveBeenCalledTimes(1);
  });

  it('quando logado com outra conta, exibe erro e botão Sair sem formulário quebrado', async () => {
    const user = userEvent.setup();
    const sair = vi.fn<Autenticacao['sair']>(async () => sucesso(undefined));
    const auth = { ...criarAutenticacaoEmMemoria([]), sair };
    const aceite: AceiteDeConvitePublico = {
      lerConvite: async () =>
        sucesso({
          id: 'conv-1',
          empresaId: 'crodiloja',
          email: 'convidado@teste.local',
          papelEmpresa: null,
          lojas: { principal: 'vendedor' },
          situacao: 'pendente',
          expiraEm: new Date(Date.now() + 86_400_000),
          versao: 1,
        }),
      aceitarConvite: async () => sucesso(undefined),
    };

    render(
      <TelaDeConvite
        empresaId="crodiloja"
        conviteId="conv-1"
        conta={{ uid: 'u-outra', email: 'outra@teste.local' }}
        autenticacao={auth}
        aceite={aceite}
        aoConcluir={() => undefined}
        aoIrParaLogin={() => undefined}
      />,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(/convidado@teste\.local/);
    expect(screen.queryByRole('button', { name: 'Aceitar convite' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(sair).toHaveBeenCalledTimes(1);
  });
});
