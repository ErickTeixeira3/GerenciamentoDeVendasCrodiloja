// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';

import type { ConviteDaEquipe } from '../aplicacao/convites';
import type { AceiteDeConvitePublico } from '../aplicacao/equipe';
import { TelaDeConvite } from './TelaDeConvite';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const convite = (email: string): ConviteDaEquipe => ({
  id: 'conv-1',
  empresaId: 'crodiloja',
  email,
  papelEmpresa: null,
  lojas: { principal: 'vendedor' },
  situacao: 'pendente',
  expiraEm: new Date(Date.now() + 86_400_000),
  versao: 1,
});

function montar(o: {
  conta?: ContaLogada | null;
  email?: string;
  prepararConta?: (uid: string) => Promise<Result<unknown>>;
  sair?: () => Promise<Result<void>>;
}) {
  const aoConcluir = vi.fn<() => void>();
  const lerConvite = vi.fn<AceiteDeConvitePublico['lerConvite']>(async () =>
    sucesso(convite(o.email ?? 'novo@teste.local')),
  );
  const aceitarConvite = vi.fn<AceiteDeConvitePublico['aceitarConvite']>(async () => sucesso(undefined));
  const prepararConta = vi.fn<(uid: string) => Promise<Result<unknown>>>(
    o.prepararConta ?? (async () => sucesso(false)),
  );
  const sair = vi.fn<() => Promise<Result<void>>>(o.sair ?? (async () => sucesso(undefined)));
  const auth = criarAutenticacaoEmMemoria([{ uid: 'u-novo', email: 'novo@teste.local', senha: 'Senha123' }]);
  render(
    <TelaDeConvite
      empresaId="crodiloja"
      conviteId="conv-1"
      conta={o.conta ?? null}
      autenticacao={auth}
      aceite={{ lerConvite, aceitarConvite }}
      prepararConta={prepararConta}
      sair={sair}
      aoConcluir={aoConcluir}
      aoIrParaLogin={() => undefined}
    />,
  );
  return { aoConcluir, lerConvite, aceitarConvite, prepararConta, sair };
}

describe('TelaDeConvite (F8-T11, F12-T05)', () => {
  it('sem conta: explica que o convite só liga uma conta que já existe; entra, prepara o aparelho e aceita (D-90)', async () => {
    const user = userEvent.setup();
    const { aoConcluir, aceitarConvite, prepararConta } = montar({});

    expect(screen.getByText(/só vale para uma conta que já existe/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Criar senha' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Já tenho conta' })).toBeNull();

    await user.type(screen.getByLabelText('Seu nome'), 'Lucas');
    await user.type(screen.getByLabelText('E-mail'), 'novo@teste.local');
    await user.type(screen.getByLabelText('Senha'), 'errada');
    await user.click(screen.getByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(aceitarConvite).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Senha'));
    await user.type(screen.getByLabelText('Senha'), 'Senha123');
    await user.click(screen.getByRole('button', { name: 'Aceitar convite' }));

    expect(prepararConta).toHaveBeenCalledWith('u-novo');
    expect(aceitarConvite).toHaveBeenCalledOnce();
    expect(aceitarConvite.mock.calls[0]?.[2]).toEqual({ uid: 'u-novo', email: 'novo@teste.local' });
    expect(prepararConta.mock.invocationCallOrder[0]).toBeLessThan(aceitarConvite.mock.invocationCallOrder[0]!);
    expect(aoConcluir).toHaveBeenCalledOnce();
  });

  it('o aparelho que não fica pronto para a conta (outra aba aberta) não lê nem aceita o convite (F4-T06)', async () => {
    const { lerConvite, prepararConta } = montar({
      conta: { uid: 'u-novo', email: 'novo@teste.local' },
      prepararConta: async () => falha(erroApp('aparelho.cacheEmUso')),
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/aberto em outra aba/);
    expect(prepararConta).toHaveBeenCalledWith('u-novo');
    expect(lerConvite).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Aceitar convite' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();
  });

  it('logado com outra conta: "Sair" só sai sem envios pendentes, e diz por que não saiu (F4-T06, RSK-20)', async () => {
    const user = userEvent.setup();
    let pendentes = true;
    const { sair } = montar({
      conta: { uid: 'u-outra', email: 'outra@teste.local' },
      email: 'convidado@teste.local',
      sair: async () => (pendentes ? falha(erroApp('aparelho.enviosPendentes')) : sucesso(undefined)),
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/convidado@teste\.local/);
    expect(screen.queryByRole('button', { name: 'Aceitar convite' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/ainda não enviadas/);
    expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();

    pendentes = false;
    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(sair).toHaveBeenCalledTimes(2);
  });
});
