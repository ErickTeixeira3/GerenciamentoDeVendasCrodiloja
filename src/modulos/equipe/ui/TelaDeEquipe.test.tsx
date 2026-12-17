// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '@plataforma/acesso/acesso';
import { sucesso } from '@plataforma/dominio/erros';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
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
    expect(screen.getAllByRole('button', { name: 'Editar' })).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Convidar por e-mail' }));
    await user.type(screen.getByLabelText('E-mail'), 'novo@teste.local');
    await user.selectOptions(screen.getByLabelText('Loja Principal'), 'vendedor');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(criarConvite).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'novo@teste.local', lojas: { principal: 'vendedor' } }),
    );
  });
});
