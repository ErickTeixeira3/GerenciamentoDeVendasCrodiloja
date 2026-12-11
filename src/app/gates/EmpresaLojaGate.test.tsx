// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { criarComposicaoDoApp, type ComposicaoDoApp } from '../composicao';
import { sessaoAtiva } from '../sessaoAtiva';
import { EmpresaLojaGate } from './EmpresaLojaGate';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import type { ParticipacoesDaConta } from '@plataforma/aplicacao/participacoes';
import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria, criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarAutenticacaoEmMemoria } from '@plataforma/infra/auth/memoria';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarParticipacoesEmMemoria } from '@plataforma/infra/participacoes/memoria';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';

const GERENTE_DE_DUAS: ParticipacoesDaConta = {
  admin: false,
  participacoes: [
    { empresaId: 'e1', papelEmpresa: 'gerente', lojas: {}, permissoes: resolverPermissoes('gerente', {}) },
  ],
  lojasPorEmpresa: { e1: ['l1', 'l2'] },
};

function montar(porConta: Record<string, ParticipacoesDaConta> = { u1: GERENTE_DE_DUAS }) {
  const relogio = criarRelogioManual(new Date('2026-12-11T12:00:00Z'));
  const banco = criarBancoEmMemoria(relogio);
  const armazenamento = criarArmazenamentoEmMemoria();
  const app = criarComposicaoDoApp({
    // O layout `empresas` (o da F6) aceita várias lojas; o `raiz` de hoje só a principal.
    criarFonteDeDados: (colecoes) => criarFonteEmMemoria(banco, colecoes, { tipo: 'empresas' }),
    relogio,
    geradorDeId: criarGeradorSequencial(),
    armazenamento,
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    autenticacao: criarAutenticacaoEmMemoria([], null),
    appVersao: '0.0.0+teste',
    participacoes: criarParticipacoesEmMemoria(porConta),
  });
  return { app, armazenamento };
}

function Onde() {
  return <p data-testid="caminho">{useLocation().pathname}</p>;
}

function renderizar(
  app: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'>,
  armazenamento: ReturnType<typeof criarArmazenamentoEmMemoria>,
  caminho: string,
  uid = 'u1',
  sair = vi.fn<() => void>(),
) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <EmpresaLojaGate conta={{ uid, email: `${uid}@teste.local` }} app={app} armazenamento={armazenamento} sair={sair}>
        {(sessao, onde) => <p>{`sessão em ${onde.empresaId}/${onde.lojaId} de ${sessao.contexto.uid}`}</p>}
      </EmpresaLojaGate>
      <Onde />
    </MemoryRouter>,
  );
}

describe('EmpresaLojaGate (F4-T06.a)', () => {
  afterEach(cleanup);

  it('com duas lojas: vai à escolha, entra na escolhida, abre a sessão e a lembra para a próxima vez', async () => {
    const { app, armazenamento } = montar();
    const { unmount } = renderizar(app, armazenamento, '/');
    await screen.findByText('Escolha a loja');
    expect(screen.getByTestId('caminho').textContent).toBe('/escolher');
    fireEvent.click(screen.getByRole('button', { name: 'e1 · l2' }));
    await screen.findByText('sessão em e1/l2 de u1');
    expect(screen.getByTestId('caminho').textContent).toBe('/e/e1/l/l2/pdv');
    expect(sessaoAtiva().contexto).toEqual({ uid: 'u1', empresaId: 'e1', lojaId: 'l2' });
    unmount();
    expect(() => sessaoAtiva()).toThrow('Nenhuma sessão aberta');

    renderizar(app, armazenamento, '/');
    await screen.findByText('sessão em e1/l2 de u1');
  });

  it('a loja da URL, se a conta entra nela; a seção é mantida', async () => {
    const { app, armazenamento } = montar();
    renderizar(app, armazenamento, '/e/e1/l/l1/vendas');
    await screen.findByText('sessão em e1/l1 de u1');
    expect(screen.getByTestId('caminho').textContent).toBe('/e/e1/l/l1/vendas');
  });

  it('conta sem loja: "Sem acesso", sem abrir sessão; o botão sai', async () => {
    const { app, armazenamento } = montar();
    const entrar = vi.spyOn(app, 'entrarNaLoja');
    const sair = vi.fn<() => void>();
    renderizar(app, armazenamento, '/', 'u9', sair);
    await screen.findByText('Sem acesso');
    expect(screen.getByText(/A conta u9@teste.local não participa de nenhuma loja/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    expect(sair).toHaveBeenCalledOnce();
    expect(entrar).not.toHaveBeenCalled();
  });

  it('falha ao ler as lojas: aviso com "Tentar de novo", que lê de novo', async () => {
    const { app, armazenamento } = montar();
    let vezes = 0;
    const comFalhaNaPrimeira: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'> = {
      lojasDaConta: async (conta) => (vezes++ === 0 ? falha(erroApp('rede.indisponivel')) : app.lojasDaConta(conta)),
      entrarNaLoja: app.entrarNaLoja,
    };
    renderizar(comFalhaNaPrimeira, armazenamento, '/e/e1/l/l1/pdv');
    await screen.findByText('Não foi possível carregar as lojas da conta');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      await Promise.resolve();
    });
    await screen.findByText('sessão em e1/l1 de u1');
    expect(vezes).toBe(2);
  });
});
