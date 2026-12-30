// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { criarComposicaoDoApp, type ComposicaoDoApp } from '../composicao';
import { EmpresaLojaGate } from './EmpresaLojaGate';
import type { RepositorioDoAdmin } from '@modulos/admin/publico/aplicacao';
import { resolverPermissoes, type PapelDaLoja } from '@plataforma/acesso/acesso';
import type { ParticipacoesDaConta } from '@plataforma/aplicacao/participacoes';
import type { RepositorioDeUsuario } from '@plataforma/aplicacao/usuario';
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

/** Sem `porConta` (`null`), as participações vêm dos `Membros` do banco, como no app (v2). */
function montar(porConta: Record<string, ParticipacoesDaConta> | null = { u1: GERENTE_DE_DUAS }, logada = false) {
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
    autenticacao: criarAutenticacaoEmMemoria([], logada ? { uid: 'u1', email: 'u1@teste.local', admin: true } : null),
    appVersao: '0.0.0+teste',
    ...(porConta ? { participacoes: criarParticipacoesEmMemoria(porConta) } : {}),
  });
  return { app, armazenamento, banco };
}

function Onde() {
  return <p data-testid="caminho">{useLocation().pathname}</p>;
}

/** O app do teste pode trazer só a entrada: sem os nomes, a escolha mostra os ids, e a situação não muda. */
type AppDoTeste = Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'> &
  Partial<Pick<ComposicaoDoApp, 'nomesDasLojas' | 'acompanharSituacao'>>;

function renderizar(
  app: AppDoTeste,
  armazenamento: ReturnType<typeof criarArmazenamentoEmMemoria>,
  caminho: string,
  uid = 'u1',
  sair = vi.fn<() => void>(),
  extras: {
    readonly usuario?: Pick<RepositorioDeUsuario, 'lerPerfil'>;
    readonly admin?: Pick<RepositorioDoAdmin, 'registrarAcessoDaPlataforma'>;
  } = {},
) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <EmpresaLojaGate
        conta={{ uid, email: `${uid}@teste.local` }}
        app={{ nomesDasLojas: async () => [], acompanharSituacao: () => () => undefined, ...app }}
        armazenamento={armazenamento}
        sair={sair}
        {...extras}
      >
        {(sessao, onde, trocarDeLoja) => (
          <>
            <p>{`sessão em ${onde.empresaId}/${onde.lojaId} de ${sessao.contexto.uid}`}</p>
            {trocarDeLoja && (
              <button type="button" onClick={trocarDeLoja}>
                Trocar de loja
              </button>
            )}
          </>
        )}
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
    unmount();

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

  it('ao navegar para uma empresa/loja recém-criada fora do cache, recarrega lojasDaConta e entra nela', async () => {
    const { app, armazenamento } = montar();
    let comNova = false;
    const dinamico: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'> = {
      lojasDaConta: async (conta) => {
        const base = await app.lojasDaConta(conta);
        if (!base.ok || !comNova) return base;
        return {
          ok: true,
          valor: [...base.valor, { empresaId: 'e2', lojaId: 'principal' }],
        };
      },
      entrarNaLoja: app.entrarNaLoja,
    };

    comNova = true;
    // Simula a lista inicialmente sem e2 (como antes da criação) e depois contendo e2
    let chamadas = 0;
    const appComRecarga: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'> = {
      lojasDaConta: async (conta) => {
        chamadas += 1;
        comNova = chamadas >= 2;
        return dinamico.lojasDaConta(conta);
      },
      entrarNaLoja: app.entrarNaLoja,
    };

    renderizar(appComRecarga, armazenamento, '/e/e2/l/principal/pdv');
    await screen.findByText('sessão em e2/principal de u1');
    expect(chamadas).toBe(2);
  });

  it('a sessão acompanha o membro: troca de papel não reabre a sessão; desativado, sai da loja (F12-T04)', async () => {
    const { app, armazenamento, banco } = montar(null);
    const membro = (lojas: Record<string, PapelDaLoja>, ativo = true) => ({
      uid: 'u1',
      papelEmpresa: null,
      lojas,
      permissoes: resolverPermissoes(null, lojas),
      ativo,
    });
    banco.semear('Empresas/e1', { situacao: 'ativa', formatoDosDados: 2, situacaoLojas: { l1: 'ativa', l2: 'ativa' } });
    banco.semear('Empresas/e1/Membros/u1', membro({ l1: 'vendedor', l2: 'vendedor' }));
    const entrar = vi.spyOn(app, 'entrarNaLoja');
    renderizar(app, armazenamento, '/e/e1/l/l1/pdv');
    await screen.findByText('sessão em e1/l1 de u1');

    await act(async () => {
      banco.semear('Empresas/e1/Membros/u1', membro({ l1: 'gerente', l2: 'vendedor' }));
      await Promise.resolve();
    });
    expect(screen.getByText('sessão em e1/l1 de u1')).toBeTruthy();
    expect(entrar).toHaveBeenCalledOnce();

    // Perde só a loja aberta: as lojas são lidas de novo e a conta entra na que sobrou.
    await act(async () => {
      banco.semear('Empresas/e1/Membros/u1', membro({ l2: 'vendedor' }));
      await Promise.resolve();
    });
    await screen.findByText('sessão em e1/l2 de u1');

    // Desativado: "Sem acesso".
    await act(async () => {
      banco.semear('Empresas/e1/Membros/u1', membro({ l2: 'vendedor' }, false));
      await Promise.resolve();
    });
    await screen.findByText('Sem acesso');
  });

  it('a sessão acompanha a empresa: suspensa, fica na loja em só leitura; encerrada, sai com o motivo (F15-T05.d)', async () => {
    const { app, armazenamento, banco } = montar();
    const empresa = { situacao: 'ativa', formatoDosDados: 2, situacaoLojas: { l1: 'ativa', l2: 'ativa' } };
    banco.semear('Empresas/e1', empresa);
    const entrar = vi.spyOn(app, 'entrarNaLoja');
    renderizar(app, armazenamento, '/e/e1/l/l1/pdv');
    await screen.findByText('sessão em e1/l1 de u1');
    const sessao = await entrar.mock.results[0]?.value;
    if (!sessao?.ok) throw new Error('esperava a sessão aberta');
    const mudar = (situacao: string) =>
      act(async () => {
        banco.semear('Empresas/e1', { ...empresa, situacao });
        await Promise.resolve();
      });

    await mudar('suspensa');
    expect(screen.getByText('sessão em e1/l1 de u1')).toBeTruthy();
    expect(sessao.valor.sessao.getState()).toMatchObject({ soLeitura: true, avisos: ['empresa.suspensa'] });
    expect(entrar).toHaveBeenCalledOnce();

    await mudar('encerrada');
    await screen.findByText('A empresa e1 está encerrada: as lojas dela não abrem mais.');
  });

  it('com mais de uma loja, troca pela escolha, com os nomes; com uma só, não há o que trocar (F15-T05.d, AF-70)', async () => {
    const { app, armazenamento, banco } = montar({
      u1: GERENTE_DE_DUAS,
      u2: { ...GERENTE_DE_DUAS, lojasPorEmpresa: { e1: ['l1'] } },
    });
    banco.semear('Empresas/e1', {
      nome: 'Crodiloja',
      situacao: 'ativa',
      formatoDosDados: 2,
      situacaoLojas: { l1: 'ativa', l2: 'ativa' },
    });
    banco.semear('Empresas/e1/Lojas/l2', { nome: 'Loja da Praça', situacao: 'ativa' });
    renderizar(app, armazenamento, '/e/e1/l/l1/pdv');
    fireEvent.click(await screen.findByRole('button', { name: 'Trocar de loja' }));
    expect(await screen.findByRole('button', { name: 'Crodiloja · l1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Crodiloja · Loja da Praça' }));
    await screen.findByText('sessão em e1/l2 de u1');
    cleanup();

    renderizar(app, armazenamento, '/', 'u2');
    await screen.findByText('sessão em e1/l1 de u2');
    expect(screen.queryByRole('button', { name: 'Trocar de loja' })).toBeNull();
  });

  it('a falha ao abrir a loja mostra o motivo, e "Tentar de novo" abre (F12-T06, AF-21)', async () => {
    const { app, armazenamento } = montar();
    let vezes = 0;
    const comFalha: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'> = {
      lojasDaConta: app.lojasDaConta,
      entrarNaLoja: async (conta, onde) =>
        vezes++ === 0 ? falha(erroApp('rede.indisponivel')) : app.entrarNaLoja(conta, onde),
    };
    renderizar(comFalha, armazenamento, '/e/e1/l/l1/pdv');
    await screen.findByText('Não foi possível abrir a loja');
    expect(screen.getByText('Falha de conexão. Verifique sua internet.')).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      await Promise.resolve();
    });
    await screen.findByText('sessão em e1/l1 de u1');
  });

  it('loja negada: "Sem acesso" com o motivo, e "Escolher outra loja" leva à escolha (F12-T06)', async () => {
    const { app, armazenamento } = montar();
    const negaL1: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'> = {
      lojasDaConta: app.lojasDaConta,
      entrarNaLoja: async (conta, onde) =>
        onde.lojaId === 'l1'
          ? falha(erroApp('acesso.negado', { detalhes: { motivo: 'empresa.encerrada' } }))
          : app.entrarNaLoja(conta, onde),
    };
    renderizar(negaL1, armazenamento, '/e/e1/l/l1/pdv');
    await screen.findByText('Sem acesso');
    expect(screen.getByText('A empresa e1 está encerrada: as lojas dela não abrem mais.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Escolher outra loja' }));
    await screen.findByText('Escolha a loja');
    fireEvent.click(screen.getByRole('button', { name: 'e1 · l2' }));
    await screen.findByText('sessão em e1/l2 de u1');
  });

  it('as lojas da conta: negadas, "Sem acesso"; sem rede, o motivo e "Tentar de novo" (F12-T06)', async () => {
    const { app, armazenamento } = montar();
    renderizar(
      { lojasDaConta: async () => falha(erroApp('acesso.negado')), entrarNaLoja: app.entrarNaLoja },
      armazenamento,
      '/',
    );
    await screen.findByText('Sem acesso');
    cleanup();
    renderizar(
      { lojasDaConta: async () => falha(erroApp('rede.indisponivel')), entrarNaLoja: app.entrarNaLoja },
      armazenamento,
      '/',
    );
    await screen.findByText('Não foi possível carregar as lojas da conta');
    expect(screen.getByText('Falha de conexão. Verifique sua internet.')).toBeTruthy();
  });

  it('admin numa empresa de cliente: informa o motivo, que vai para a auditoria, e a loja abre (F12-T06, D-71)', async () => {
    const admin: ParticipacoesDaConta = { admin: true, participacoes: [], lojasPorEmpresa: { e1: ['l1'] } };
    const { app, armazenamento, banco } = montar({ u1: admin }, true);
    banco.semear('Empresas/e1', { situacao: 'ativa', formatoDosDados: 2, situacaoLojas: { l1: 'ativa' } });
    renderizar(app, armazenamento, '/e/e1/l/l1/pdv', 'u1', vi.fn<() => void>(), { admin: app.admin });
    await screen.findByText('Acesso da plataforma');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar e acessar' }));
    await screen.findByText('Informe um motivo com pelo menos 3 caracteres.');
    fireEvent.change(screen.getByLabelText('Motivo do acesso'), {
      target: { value: 'Conferir estoque a pedido do titular' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Registrar e acessar' }));
      await Promise.resolve();
    });
    await screen.findByText('sessão em e1/l1 de u1');
    const acessos = banco.caminhos().filter((c) => c.startsWith('Empresas/e1/Auditoria/AcessoDaPlataforma-'));
    expect(acessos.map((c) => banco.ler(c)?.['resumo'])).toEqual(['Conferir estoque a pedido do titular']);
  });

  it('a última loja vem de Usuarios/{uid}.ultimoContexto, antes da lembrada no aparelho (F12-T06, §4.6)', async () => {
    const { app, armazenamento, banco } = montar();
    banco.semear('Usuarios/u1', { ultimoContexto: { empresaId: 'e1', lojaId: 'l2' }, versao: 1 });
    armazenamento.gravar('gate:u1:ultimaLoja', JSON.stringify({ empresaId: 'e1', lojaId: 'l1' }));
    renderizar(app, armazenamento, '/', 'u1', vi.fn<() => void>(), { usuario: app.usuario });
    await screen.findByText('sessão em e1/l2 de u1');
    expect(screen.getByTestId('caminho').textContent).toBe('/e/e1/l/l2/pdv');

    // A do servidor que não vale mais (loja fora da conta) cede a vez à do aparelho.
    cleanup();
    banco.semear('Usuarios/u1', { ultimoContexto: { empresaId: 'e1', lojaId: 'l9' }, versao: 2 });
    armazenamento.gravar('gate:u1:ultimaLoja', JSON.stringify({ empresaId: 'e1', lojaId: 'l1' }));
    renderizar(app, armazenamento, '/', 'u1', vi.fn<() => void>(), { usuario: app.usuario });
    await screen.findByText('sessão em e1/l1 de u1');
    expect(screen.getByTestId('caminho').textContent).toBe('/e/e1/l/l1/pdv');
  });
});
