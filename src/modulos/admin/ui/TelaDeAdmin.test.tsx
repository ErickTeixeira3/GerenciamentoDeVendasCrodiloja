// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';

import type { RepositorioDoAdmin } from '../aplicacao/admin';
import { ProvedorDoAdmin } from './ProvedorDoAdmin';
import { TelaDeAdmin } from './TelaDeAdmin';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('TelaDeAdmin (F8-T08, F8-T09, F8-T12)', () => {
  it('lista empresas, planos e erros, e exige motivo para AcessoDaPlataforma (D-71)', async () => {
    const user = userEvent.setup();
    const registrarAcesso = vi.fn<RepositorioDoAdmin['registrarAcessoDaPlataforma']>(async () => sucesso(undefined));
    const navegar = vi.fn<(empresaId: string, lojaId: string) => void>();
    const repo: RepositorioDoAdmin = {
      listarEmpresas: async () =>
        sucesso([
          {
            id: 'emp-1',
            nome: 'Cliente Alpha',
            documento: null,
            situacao: 'ativa',
            titularUid: 'u1',
            situacaoLojas: { principal: 'ativa' },
            assinatura: {
              planoId: 'interno',
              planoVersao: 1,
              limites: PLANO_INTERNO.limites,
              recursos: PLANO_INTERNO.recursos,
              testeAte: null,
              desde: new Date('2026-12-01T00:00:00Z'),
            },
            versao: 1,
          },
        ]),
      listarPlanos: async () => sucesso([{ id: 'interno', ...PLANO_INTERNO, versao: 1 }]),
      salvarPlano: vi.fn<RepositorioDoAdmin['salvarPlano']>(async () =>
        sucesso({ id: 'interno', ...PLANO_INTERNO, versao: 2 }),
      ),
      alterarSituacaoEmpresa: vi.fn<RepositorioDoAdmin['alterarSituacaoEmpresa']>(async () => sucesso(undefined)),
      alterarPlanoEmpresa: vi.fn<RepositorioDoAdmin['alterarPlanoEmpresa']>(async () => sucesso(undefined)),
      registrarAcessoDaPlataforma: registrarAcesso,
      listarErrosApp: async () =>
        sucesso([
          {
            id: 'u1-2026-12-17-12345678',
            uid: 'u1',
            em: new Date('2026-12-17T12:00:00Z'),
            empresaId: 'emp-1',
            lojaId: 'principal',
            appVersao: '0.0.0+abc',
            rota: '/pdv',
            mensagem: 'Falha simulada',
            pilha: 'Error: Falha simulada',
            contexto: {},
          },
        ]),
      criadorDeEmpresa: {
        criarEmpresa: vi.fn<RepositorioDoAdmin['criadorDeEmpresa']['criarEmpresa']>(async () =>
          sucesso({ empresaId: 'nova', lojaId: 'principal' }),
        ),
      },
    };

    render(
      <ProvedorDoAdmin valor={{ repositorio: repo, navegarParaEmpresa: navegar }}>
        <TelaDeAdmin />
      </ProvedorDoAdmin>,
    );

    expect(await screen.findByText('Cliente Alpha')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Acessar: Cliente Alpha' }));
    await user.type(screen.getByLabelText('Motivo do acesso'), 'Atendimento chamado #42');
    await user.click(screen.getByRole('button', { name: 'Registrar e acessar' }));

    expect(registrarAcesso).toHaveBeenCalledWith('emp-1', 'Atendimento chamado #42');
    expect(navegar).toHaveBeenCalledWith('emp-1', 'principal');

    await user.click(screen.getByRole('button', { name: /Erros do App/ }));
    expect(await screen.findByText('Falha simulada')).toBeInTheDocument();
  });

  it('a lista que não pôde ser lida mostra o motivo, e "Tentar de novo" relê (F14-T05, AF-51)', async () => {
    const user = userEvent.setup();
    const semRede = erroApp('rede.indisponivel');
    let vez = 0;
    const listarPlanos = vi.fn<RepositorioDoAdmin['listarPlanos']>(async () =>
      ++vez === 1 ? falha(semRede) : sucesso([{ id: 'interno', ...PLANO_INTERNO, versao: 1 }]),
    );
    const repo: RepositorioDoAdmin = {
      listarEmpresas: async () => sucesso([]),
      listarPlanos,
      salvarPlano: vi.fn<RepositorioDoAdmin['salvarPlano']>(),
      alterarSituacaoEmpresa: vi.fn<RepositorioDoAdmin['alterarSituacaoEmpresa']>(),
      alterarPlanoEmpresa: vi.fn<RepositorioDoAdmin['alterarPlanoEmpresa']>(),
      registrarAcessoDaPlataforma: vi.fn<RepositorioDoAdmin['registrarAcessoDaPlataforma']>(),
      listarErrosApp: async () => sucesso([]),
      criadorDeEmpresa: { criarEmpresa: vi.fn<RepositorioDoAdmin['criadorDeEmpresa']['criarEmpresa']>() },
    };
    render(
      <ProvedorDoAdmin valor={{ repositorio: repo, navegarParaEmpresa: vi.fn<(e: string, l: string) => void>() }}>
        <TelaDeAdmin />
      </ProvedorDoAdmin>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o painel: Falha de conexão. Verifique sua internet.',
    );
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('button', { name: /Planos \(1\)/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
