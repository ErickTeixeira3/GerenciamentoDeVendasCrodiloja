// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ACOES_DA_PLATAFORMA, montarAcoes, resolverPermissoes } from '@plataforma/acesso/acesso';
import { PLANO_INTERNO } from '@plataforma/assinatura/assinatura';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { toast } from '@plataforma/ui/avisos/toast';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';
import { criarStoreDaSessao } from '@plataforma/ui/sessao/store';

import type { RepositorioDaEmpresa } from '../aplicacao/empresa';
import { ProvedorDaEmpresa } from './ProvedorDaEmpresa';
import { TelaDaEmpresa } from './TelaDaEmpresa';

const ACOES = montarAcoes(ACOES_DA_PLATAFORMA).congelar();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const EXPORTACAO = {
  versao: 1 as const,
  exportadoEm: '2026-12-17T12:00:00Z',
  escopo: 'empresa' as const,
  empresaId: 'crodiloja',
  lojaId: null,
  colecoes: [],
};

function montarTela(
  criarLoja: RepositorioDaEmpresa['criarLoja'],
  exportarJson: RepositorioDaEmpresa['exportarJson'] = async () => sucesso(EXPORTACAO),
  antes: (carregar: RepositorioDaEmpresa['carregar']) => RepositorioDaEmpresa['carregar'] = (carregar) => carregar,
) {
  const repo: RepositorioDaEmpresa = {
    carregar: antes(async () =>
      sucesso({
        empresa: {
          id: 'crodiloja',
          nome: 'Crodiloja',
          documento: null,
          situacao: 'ativa',
          titularUid: 'u-tit',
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
        lojas: [{ id: 'principal', nome: 'Principal', situacao: 'ativa', fusoHorario: 'America/Sao_Paulo', versao: 1 }],
        uso: { lojas: 1, produtos: 10, depositos: 2, membros: 3, fotos: 5, vendasMes: 40, mesReferencia: '2026-12' },
      }),
    ),
    criarLoja,
    novoIdDeLoja: vi
      .fn<RepositorioDaEmpresa['novoIdDeLoja']>()
      .mockReturnValueOnce('loja-a')
      .mockReturnValueOnce('loja-b'),
    encerrarLoja: vi.fn<RepositorioDaEmpresa['encerrarLoja']>(async () => sucesso(undefined)),
    exportarJson,
    exportarPlanilhas: vi.fn<RepositorioDaEmpresa['exportarPlanilhas']>(async () => sucesso([])),
  };

  const sessao = criarStoreDaSessao(
    { uid: 'u-tit', email: 'tit@teste.local' },
    { uid: 'u-tit', empresaId: 'crodiloja', lojaId: 'principal' },
    { admin: false, permissoes: resolverPermissoes('titular', {}) },
    ACOES,
  );

  render(
    <ProvedorDaSessao store={sessao}>
      <ProvedorDaEmpresa valor={{ repositorio: repo }}>
        <TelaDaEmpresa />
      </ProvedorDaEmpresa>
    </ProvedorDaSessao>,
  );
}

describe('TelaDaEmpresa (F8-T09, F8-T10, F8-T12)', () => {
  it('mostra uso do plano, cria nova loja e exporta JSON/CSV conforme permissões', async () => {
    const user = userEvent.setup();
    const criarLoja = vi.fn<RepositorioDaEmpresa['criarLoja']>(async () =>
      sucesso({ id: 'filial', nome: 'Filial Sul', situacao: 'ativa', fusoHorario: 'America/Sao_Paulo', versao: 1 }),
    );
    const exportarJson = vi.fn<RepositorioDaEmpresa['exportarJson']>(async () => sucesso(EXPORTACAO));
    montarTela(criarLoja, exportarJson);

    expect(await screen.findByText('Crodiloja')).toBeInTheDocument();
    expect(screen.getByText('40 / Sem limite')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nova loja' }));
    await user.type(screen.getByLabelText('Nome da loja'), 'Filial Sul');
    await user.click(screen.getByRole('button', { name: 'Criar loja' }));
    expect(criarLoja).toHaveBeenCalledWith({ nome: 'Filial Sul', lojaId: 'loja-a' });

    await user.click(screen.getByRole('button', { name: 'Exportar empresa (JSON)' }));
    expect(exportarJson).toHaveBeenCalledWith('empresa');
  });

  it('acima do limite de vendas do mês, avisa sem bloquear; dentro dele, não (Q-30, D-59; AF-78)', async () => {
    const comLimite = (vendasMes: number) =>
      montarTela(
        vi.fn<RepositorioDaEmpresa['criarLoja']>(),
        vi.fn<RepositorioDaEmpresa['exportarJson']>(),
        (carregar) => async () => {
          const r = await carregar();
          if (!r.ok) return r;
          const { empresa } = r.valor;
          const assinatura = { ...empresa.assinatura, limites: { ...empresa.assinatura.limites, vendasMes } };
          return sucesso({ ...r.valor, empresa: { ...empresa, assinatura } });
        },
      );
    const aviso = 'Acima do limite do plano. As vendas continuam liberadas.';
    comLimite(40);
    expect(await screen.findByText('40 / 40')).toBeInTheDocument();
    expect(screen.queryByText(aviso)).toBeNull();
    cleanup();
    comLimite(39);
    expect(await screen.findByText('40 / 39')).toBeInTheDocument();
    expect(screen.getByText(aviso)).toBeInTheDocument();
  });

  it('os dados que não puderam ser lidos e a exportação que não saiu mostram o motivo (F14-T05, AF-31, AF-51)', async () => {
    const user = userEvent.setup();
    const semRede = erroApp('rede.indisponivel');
    const erros: string[] = [];
    vi.spyOn(toast, 'error').mockImplementation((m) => void erros.push(m));
    const exportarJson = vi.fn<RepositorioDaEmpresa['exportarJson']>(async () =>
      falha({ ...semRede, detalhes: { colecao: 'loja/Vendas', lojaId: 'principal' } }),
    );
    montarTela(vi.fn<RepositorioDaEmpresa['criarLoja']>(), exportarJson, (carregar) => {
      let vez = 0;
      return async () => (++vez === 1 ? falha(semRede) : carregar());
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os dados da empresa: Falha de conexão. Verifique sua internet.',
    );
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByText('Crodiloja')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Exportar loja (JSON)' }));
    expect(erros).toEqual([
      'A exportação não saiu: não foi possível ler Vendas (Principal). Falha de conexão. Verifique sua internet.',
    ]);
  });

  it('a nova tentativa com o mesmo nome termina a mesma loja; outro nome é outra loja (F11-T07.b, AF-09)', async () => {
    const user = userEvent.setup();
    const criarLoja = vi.fn<RepositorioDaEmpresa['criarLoja']>(async () => falha(erroApp('rede.indisponivel')));
    montarTela(criarLoja);
    expect(await screen.findByText('Crodiloja')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Nova loja' }));
    await user.type(screen.getByLabelText('Nome da loja'), 'Filial Sul');
    await user.click(screen.getByRole('button', { name: 'Criar loja' }));
    await user.click(screen.getByRole('button', { name: 'Criar loja' }));
    await user.type(screen.getByLabelText('Nome da loja'), ' 2');
    await user.click(screen.getByRole('button', { name: 'Criar loja' }));

    expect(criarLoja.mock.calls.map(([e]) => e)).toEqual([
      { nome: 'Filial Sul', lojaId: 'loja-a' },
      { nome: 'Filial Sul', lojaId: 'loja-a' },
      { nome: 'Filial Sul 2', lojaId: 'loja-b' },
    ]);
  });
});
