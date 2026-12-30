// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '@plataforma/acesso/acesso';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';

import type { RepositorioDeEquipe } from '../aplicacao/equipe';
import { ProvedorDaEquipe } from './ProvedorDaEquipe';
import { TelaDeEquipe } from './TelaDeEquipe';

const ACOES = montarAcoes(ACOES_DA_PLATAFORMA).congelar();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TelaDeEquipe (F8-T01 e F8-T11)', () => {
  it('lista membros e convites, impede alterar o próprio papel e permite criar convite', async () => {
    const user = userEvent.setup();
    const criarConvite = vi.fn<RepositorioDeEquipe['criarConvite']>(async () =>
      sucesso({
        id: 'conv-1',
        empresaId: 'crodiloja',
        email: 'novo@teste.local',
        papelEmpresa: null,
        lojas: { principal: 'vendedor' as const },
        situacao: 'pendente',
        expiraEm: new Date('2026-12-25T00:00:00Z'),
        versao: 1,
      }),
    );
    const repo: RepositorioDeEquipe = {
      listarMembros: async () =>
        sucesso([
          {
            uid: 'u-tit',
            nome: 'Maria Titular',
            papelEmpresa: 'titular',
            lojas: {},
            permissoes: resolverPermissoes('titular', {}),
            ativo: true,
            versao: 1,
          },
          {
            uid: 'u-vend',
            nome: 'João Vendedor',
            papelEmpresa: null,
            lojas: { principal: 'vendedor' },
            permissoes: resolverPermissoes(null, { principal: 'vendedor' }),
            ativo: true,
            versao: 1,
          },
        ]),
      listarLojas: async () => sucesso([{ id: 'principal', nome: 'Loja Principal', situacao: 'ativa' }]),
      salvarMembro: vi.fn<RepositorioDeEquipe['salvarMembro']>(async () => sucesso(undefined)),
      listarConvites: async () => sucesso([]),
      criarConvite,
      cancelarConvite: vi.fn<RepositorioDeEquipe['cancelarConvite']>(async () => sucesso(undefined)),
    };

    const sessao = criarStoreDaSessao(
      { uid: 'u-tit', email: 'maria@teste.local' },
      { uid: 'u-tit', empresaId: 'crodiloja', lojaId: 'principal' },
      { admin: false, permissoes: resolverPermissoes('titular', {}) },
      ACOES,
    );

    render(
      <ProvedorDaSessao store={sessao}>
        <ProvedorDaEquipe valor={{ repositorio: repo }}>
          <TelaDeEquipe />
        </ProvedorDaEquipe>
      </ProvedorDaSessao>,
    );

    expect(await screen.findByText('Maria Titular')).toBeInTheDocument();
    expect(screen.getByText('João Vendedor')).toBeInTheDocument();
    // Apenas o outro membro (João) tem botão "Editar" (ninguém muda o próprio papel)
    expect(screen.getAllByRole('button', { name: /^Editar/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Editar: João Vendedor' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Convidar por e-mail' }));
    await user.type(screen.getByLabelText('E-mail'), 'novo@teste.local');
    await user.selectOptions(screen.getByLabelText('Loja Principal'), 'vendedor');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(criarConvite).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'novo@teste.local', lojas: { principal: 'vendedor' } }),
    );
  });
});

describe('TelaDeEquipe: a leitura que falha e o link que não copia (F14-T05, AF-51)', () => {
  it('a lista que falhou mostra o motivo e "Tentar de novo" relê; o link que não copia aparece para copiar à mão', async () => {
    const user = userEvent.setup();
    const semRede = erroApp('rede.indisponivel');
    let vez = 0;
    const repo: RepositorioDeEquipe = {
      listarMembros: async () =>
        ++vez === 1
          ? falha(semRede)
          : sucesso([
              {
                uid: 'u-tit',
                nome: 'Maria Titular',
                papelEmpresa: 'titular',
                lojas: {},
                permissoes: resolverPermissoes('titular', {}),
                ativo: true,
                versao: 1,
              },
            ]),
      listarLojas: async () => sucesso([{ id: 'principal', nome: 'Loja Principal', situacao: 'ativa' }]),
      salvarMembro: vi.fn<RepositorioDeEquipe['salvarMembro']>(),
      listarConvites: async () =>
        sucesso([
          {
            id: 'conv-1',
            empresaId: 'crodiloja',
            email: 'novo@teste.local',
            papelEmpresa: null,
            lojas: { principal: 'vendedor' as const },
            situacao: 'pendente',
            expiraEm: new Date(Date.now() + 86_400_000),
            versao: 1,
          },
        ]),
      criarConvite: vi.fn<RepositorioDeEquipe['criarConvite']>(),
      cancelarConvite: vi.fn<RepositorioDeEquipe['cancelarConvite']>(),
    };
    const sessao = criarStoreDaSessao(
      { uid: 'u-tit', email: 'maria@teste.local' },
      { uid: 'u-tit', empresaId: 'crodiloja', lojaId: 'principal' },
      { admin: false, permissoes: resolverPermissoes('titular', {}) },
      ACOES,
    );
    const erros: string[] = [];
    vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(m));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <ProvedorDaSessao store={sessao}>
        <ProvedorDaEquipe valor={{ repositorio: repo }}>
          <TelaDeEquipe />
        </ProvedorDaEquipe>
      </ProvedorDaSessao>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar a equipe: Falha de conexão. Verifique sua internet.',
    );
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Maria Titular')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Convites/ }));
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('NotAllowedError'));
    await user.click(screen.getByRole('button', { name: /^Copiar link: / }));
    expect(erros).toEqual([
      `Não foi possível copiar o link. Copie-o daqui: ${window.location.origin}/convite/crodiloja/conv-1`,
    ]);
  });
});

describe('TelaDeEquipe: um titular só (F12-T03, D-93)', () => {
  const MEMBROS = [
    {
      uid: 'u-tit',
      nome: 'Maria Titular',
      papelEmpresa: 'titular' as const,
      lojas: {},
      permissoes: resolverPermissoes('titular', {}),
      ativo: true,
      versao: 1,
    },
    {
      uid: 'u-ger',
      nome: 'Gil Gerente',
      papelEmpresa: 'gerente' as const,
      lojas: {},
      permissoes: resolverPermissoes('gerente', {}),
      ativo: true,
      versao: 1,
    },
  ];

  function renderizar(
    ator: { admin: boolean; papel: 'titular' | null },
    salvarMembro: RepositorioDeEquipe['salvarMembro'],
  ) {
    const repo: RepositorioDeEquipe = {
      listarMembros: async () => sucesso(MEMBROS),
      listarLojas: async () => sucesso([{ id: 'principal', nome: 'Loja Principal', situacao: 'ativa' }]),
      salvarMembro,
      listarConvites: async () => sucesso([]),
      criarConvite: vi.fn<RepositorioDeEquipe['criarConvite']>(),
      cancelarConvite: vi.fn<RepositorioDeEquipe['cancelarConvite']>(),
    };
    const uid = ator.admin ? 'u-admin' : 'u-tit';
    const sessao = criarStoreDaSessao(
      { uid, email: `${uid}@teste.local` },
      { uid, empresaId: 'crodiloja', lojaId: 'principal' },
      { admin: ator.admin, permissoes: resolverPermissoes(ator.papel, {}) },
      ACOES,
    );
    render(
      <ProvedorDaSessao store={sessao}>
        <ProvedorDaEquipe valor={{ repositorio: repo }}>
          <TelaDeEquipe />
        </ProvedorDaEquipe>
      </ProvedorDaSessao>,
    );
  }

  const opcoesDoPapel = () =>
    Array.from(screen.getByLabelText('Papel na empresa').querySelectorAll('option')).map((o) => o.textContent);

  it('o membro novo e o convite não oferecem o papel de titular', async () => {
    const user = userEvent.setup();
    renderizar({ admin: false, papel: 'titular' }, vi.fn());
    await screen.findByText('Gil Gerente');

    await user.click(screen.getByRole('button', { name: 'Adicionar membro' }));
    expect(opcoesDoPapel()).toEqual(['Sem papel na empresa', 'Gerente da empresa']);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await user.click(screen.getByRole('button', { name: 'Convidar por e-mail' }));
    expect(opcoesDoPapel()).toEqual(['Sem papel na empresa', 'Gerente da empresa']);
  });

  it('a recusa do caso de uso aparece com o motivo, e nada é gravado', async () => {
    const user = userEvent.setup();
    const erros: string[] = [];
    vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(String(m)));
    // O servidor tem só a titular: desativá-la deixaria a empresa sem titular ativo
    const salvarMembro = vi.fn<RepositorioDeEquipe['salvarMembro']>(async (_entrada, conferir) => conferir(MEMBROS));
    renderizar({ admin: true, papel: null }, salvarMembro);
    await screen.findByText('Maria Titular');

    // O admin edita a titular: o formulário mostra o papel dela
    await user.click(screen.getByRole('button', { name: 'Editar: Maria Titular' }));
    expect(opcoesDoPapel()).toEqual(['Sem papel na empresa', 'Gerente da empresa', 'Titular']);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await user.click(screen.getByRole('button', { name: 'Desativar: Maria Titular' }));
    expect(salvarMembro).toHaveBeenCalledTimes(1);
    expect(erros).toEqual(['A empresa precisa manter ao menos um titular ativo.']);
  });
});

describe('TelaDeEquipe: o limite de membros do plano (F14-T03.c)', () => {
  it('o membro novo mostra o "N de M" e não salva com o limite atingido; editar um membro não conta', async () => {
    const user = userEvent.setup();
    const repo: RepositorioDeEquipe = {
      listarMembros: async () =>
        sucesso([
          {
            uid: 'u-vend',
            nome: 'João Vendedor',
            papelEmpresa: null,
            lojas: { principal: 'vendedor' },
            permissoes: resolverPermissoes(null, { principal: 'vendedor' }),
            ativo: true,
            versao: 1,
          },
        ]),
      listarLojas: async () => sucesso([{ id: 'principal', nome: 'Loja Principal', situacao: 'ativa' }]),
      salvarMembro: vi.fn<RepositorioDeEquipe['salvarMembro']>(async () => sucesso(undefined)),
      listarConvites: async () => sucesso([]),
      criarConvite: vi.fn<RepositorioDeEquipe['criarConvite']>(),
      cancelarConvite: vi.fn<RepositorioDeEquipe['cancelarConvite']>(async () => sucesso(undefined)),
    };
    const sessao = criarStoreDaSessao(
      { uid: 'u-tit', email: 'maria@teste.local' },
      { uid: 'u-tit', empresaId: 'crodiloja', lojaId: 'principal' },
      { admin: false, permissoes: resolverPermissoes('titular', {}) },
      ACOES,
      {},
      { limites: { membros: 2 } },
    );
    sessao.getState().receberUso({ membros: 2 });
    render(
      <ProvedorDaSessao store={sessao}>
        <ProvedorDaEquipe valor={{ repositorio: repo }}>
          <TelaDeEquipe />
        </ProvedorDaEquipe>
      </ProvedorDaSessao>,
    );
    expect(await screen.findByText('João Vendedor')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t('equipe.novoMembro') }));
    expect(screen.getByText('Limite do plano atingido: 2 de 2 membros')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('equipe.salvar') })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: t('equipe.cancelar') }));
    await user.click(screen.getByRole('button', { name: 'Editar: João Vendedor' }));
    expect(screen.queryByText(/do plano/)).toBeNull();
    expect(screen.getByRole('button', { name: t('equipe.salvar') })).toBeEnabled();
  });
});
