// O caso de uso de salvar membro em memória (F12-T03; AF-16, plano §5.3 item 6, D-93): com o repositório v2 sobre o
// banco em memória, as invariantes são conferidas contra os membros do banco, na transação, e a recusa não grava nada.
import { describe, expect, it } from 'vitest';

import {
  ACOES_DA_PLATAFORMA,
  montarAcoes,
  resolverPermissoes,
  SEM_PERMISSOES,
  type PapelDaEmpresa,
  type PapelDaLoja,
} from '@plataforma/acesso/acesso';
import { conferirNoPlano, SEM_LIMITES, type LimitesDoPlano } from '@plataforma/aplicacao/limites';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_CONVITES,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
} from '@plataforma/modulo.dados';
import { chaveDaColecao, criarRegistroDeColecoes } from '@plataforma/registros/colecoes';

import { criarRepositorioDeEquipeV2 } from '../infra/repositoriosV2';
import type { RepositorioDeEquipe } from './equipe';
import type { MembroDaEquipe } from './membros';
import { salvarMembroDaEquipe, type QuemMexeNaEquipe } from './salvarMembro';

const ACOES = montarAcoes(ACOES_DA_PLATAFORMA).congelar();
const EMPRESA = 'Empresas/emp-1';
const L1 = 'principal';

const quem = (uid: string, papelEmpresa: PapelDaEmpresa | null, lojas: Record<string, PapelDaLoja> = {}) =>
  ({
    ator: { admin: false, permissoes: resolverPermissoes(papelEmpresa, lojas) },
    uid,
    lojaId: L1,
    acoes: ACOES,
  }) satisfies QuemMexeNaEquipe;
const TITULAR = quem('u-tit', 'titular');
const ADMIN: QuemMexeNaEquipe = { ...quem('u-admin', null), ator: { admin: true, permissoes: SEM_PERMISSOES } };

const entrada = (
  uid: string,
  papelEmpresa: PapelDaEmpresa | null,
  lojas: Record<string, PapelDaLoja>,
  ativo = true,
) => ({
  uid,
  nome: uid,
  papelEmpresa,
  lojas,
  ativo,
});
const comoNaTela = (e: ReturnType<typeof entrada>): MembroDaEquipe => ({
  ...e,
  permissoes: resolverPermissoes(e.papelEmpresa, e.lojas),
  versao: 1,
});

/** O banco em memória com a equipe dada e o repositório v2 sobre ele. */
function montar(equipe: readonly ReturnType<typeof entrada>[], limites: LimitesDoPlano = SEM_LIMITES) {
  const relogio = { agora: () => new Date('2026-12-22T12:00:00Z') };
  const banco = criarBancoEmMemoria(relogio);
  banco.semear(`${EMPRESA}/Uso/atual`, { lojas: 1, produtos: 0, depositos: 1, membros: equipe.length, fotos: 0 });
  for (const m of equipe) {
    banco.semear(`${EMPRESA}/Membros/${m.uid}`, {
      ...m,
      permissoes: resolverPermissoes(m.papelEmpresa, m.lojas),
      excluido: false,
      versao: 1,
    });
  }
  const colecoes = criarRegistroDeColecoes([
    COLECAO_DE_MEMBROS,
    COLECAO_DE_CONVITES,
    COLECAO_DE_LOJAS,
    COLECAO_DE_AUDITORIA,
    COLECAO_DO_USO_ATUAL,
    COLECAO_DO_USO_DO_MES,
  ]);
  const sessao = criarFonteEmMemoria(banco, colecoes).abrirSessao({ empresaId: 'emp-1', lojaId: L1 });
  let seq = 0;
  const repositorio = criarRepositorioDeEquipeV2(
    {
      leitor: sessao.leitor,
      unidadeDeTrabalho: sessao.unidadeDeTrabalho,
      geradorDeId: { novoId: () => `id-${++seq}` },
      relogio,
      uid: () => 'u-quem-grava',
      appVersao: '0.0.0+teste',
      auditoria: chaveDaColecao(COLECAO_DE_AUDITORIA),
      empresaId: 'emp-1',
      lojaId: L1,
      contadorDeUso: criarContadorDeUsoV2({
        usoAtual: criarContadoresV2(chaveDaColecao(COLECAO_DO_USO_ATUAL)),
        usoDoMes: criarContadoresV2(chaveDaColecao(COLECAO_DO_USO_DO_MES)),
        fusoHorario: 'America/Sao_Paulo',
      }),
      limites,
    },
    {
      membros: chaveDaColecao(COLECAO_DE_MEMBROS),
      convites: chaveDaColecao(COLECAO_DE_CONVITES),
      lojas: chaveDaColecao(COLECAO_DE_LOJAS),
    },
  );
  const salvar = (q: QuemMexeNaEquipe, e: ReturnType<typeof entrada>, anterior: MembroDaEquipe | null = null) =>
    salvarMembroDaEquipe(repositorio, q, { entrada: e, anterior, lojasAtivas: [L1] });
  return { banco, salvar, membro: (uid: string) => banco.ler(`${EMPRESA}/Membros/${uid}`) };
}

const EQUIPE_BASE = [entrada('u-tit', 'titular', {}), entrada('u-ger', 'gerente', {})];

describe('salvarMembroDaEquipe (F12-T03, AF-16, D-93)', () => {
  it('grava o membro, a auditoria e o uso quando tudo confere', async () => {
    const { banco, salvar, membro } = montar(EQUIPE_BASE);
    expect(await salvar(TITULAR, entrada('u-vend', null, { [L1]: 'vendedor' }))).toEqual(sucesso(undefined));
    expect(membro('u-vend')?.['ativo']).toBe(true);
    expect(banco.ler(`${EMPRESA}/Auditoria/Membro-u-vend-1`)?.['acao']).toBe('criar');
    expect(banco.ler(`${EMPRESA}/Uso/atual`)?.['membros']).toBe(3);
  });

  it('o membro ativo que passa do limite do plano é recusado, sem gravar; o inativo não conta (F15-T05.h, AF-75)', async () => {
    const noLimite: LimitesDoPlano = {
      conferir: (recurso, acrescimo) =>
        Promise.resolve(conferirNoPlano({ limites: { membros: 2 } }, { membros: 2 }, recurso, acrescimo)),
    };
    const { banco, salvar, membro } = montar(EQUIPE_BASE, noLimite);
    const recusa = falha(erroApp('limite.excedido', { detalhes: { recurso: 'membros', limite: 2, uso: 2 } }));
    const vendedor = (ativo: boolean) => entrada('u-vend', null, { [L1]: 'vendedor' }, ativo);
    expect(await salvar(TITULAR, vendedor(true))).toEqual(recusa);
    expect(membro('u-vend')).toBeNull();

    expect(await salvar(TITULAR, vendedor(false))).toEqual(sucesso(undefined));
    expect(await salvar(TITULAR, vendedor(true), comoNaTela(vendedor(false)))).toEqual(recusa);
    expect(membro('u-vend')).toMatchObject({ ativo: false, versao: 1 });
    expect(banco.ler(`${EMPRESA}/Uso/atual`)?.['membros']).toBe(2);
  });

  it('recusa antes de gravar o que se confere só com a mudança', async () => {
    const { salvar, membro } = montar(EQUIPE_BASE);
    // Ninguém muda o próprio membro
    expect(await salvar(TITULAR, entrada('u-tit', 'titular', {}, false))).toEqual(
      falha(erroApp('equipe.proprioMembro')),
    );
    // Só o admin mexe no titular (D-93): nem criar outro, nem promover
    expect(await salvar(TITULAR, entrada('u-novo', 'titular', {}))).toEqual(
      falha(erroApp('equipe.titularSoPeloAdmin')),
    );
    expect(await salvar(TITULAR, entrada('u-ger', 'titular', {}), comoNaTela(entrada('u-ger', 'gerente', {})))).toEqual(
      falha(erroApp('equipe.titularSoPeloAdmin')),
    );
    // Membro ativo sem papel
    expect(await salvar(TITULAR, entrada('u-vazio', null, {}))).toEqual(falha(erroApp('equipe.semPapel')));
    // O gerente da empresa não cria gerente da empresa (só o titular, D-57)
    expect(await salvar(quem('u-ger', 'gerente'), entrada('u-ger2', 'gerente', {}))).toEqual(
      falha(erroApp('acesso.negado')),
    );
    expect(membro('u-novo')).toBeNull();
    expect(membro('u-ger')?.['papelEmpresa']).toBe('gerente');
    expect(membro('u-vazio')).toBeNull();
  });

  it('um titular só: o admin não cria um segundo titular', async () => {
    const { salvar, membro } = montar(EQUIPE_BASE);
    expect(await salvar(ADMIN, entrada('u-novo', 'titular', {}))).toEqual(falha(erroApp('equipe.maisDeUmTitular')));
    expect(membro('u-novo')).toBeNull();
  });

  it('um titular ativo: o admin não desativa nem rebaixa o único titular', async () => {
    const { salvar, membro } = montar(EQUIPE_BASE);
    expect(await salvar(ADMIN, entrada('u-tit', 'titular', {}, false))).toEqual(
      falha(erroApp('equipe.semTitularAtivo')),
    );
    expect(await salvar(ADMIN, entrada('u-tit', 'gerente', {}))).toEqual(falha(erroApp('equipe.semTitularAtivo')));
    expect(membro('u-tit')).toMatchObject({ papelEmpresa: 'titular', ativo: true });
  });

  it('a loja não perde quem a administre, pelo que está no banco e não na tela', async () => {
    // Dado antigo: o titular inativo, e o gerente da loja é o único que a administra.
    const { salvar, membro } = montar([
      entrada('u-tit', 'titular', {}, false),
      entrada('u-gl', null, { [L1]: 'gerente' }),
    ]);
    const naTela = comoNaTela(entrada('u-gl', null, { [L1]: 'vendedor' }));
    expect(await salvar(ADMIN, entrada('u-gl', null, { [L1]: 'vendedor' }), naTela)).toEqual(
      falha(erroApp('equipe.lojaSemGestor', { detalhes: { lojaId: L1 } })),
    );
    expect(membro('u-gl')?.['lojas']).toEqual({ [L1]: 'gerente' });
  });

  it('um titular antigo a mais não trava o resto da equipe; só o admin o corrige', async () => {
    const { salvar, membro } = montar([...EQUIPE_BASE, entrada('u-tit2', 'titular', {})]);
    expect(await salvar(TITULAR, entrada('u-ger', 'gerente', { [L1]: 'gerente' }))).toEqual(sucesso(undefined));
    expect(await salvar(TITULAR, entrada('u-tit2', 'titular', {}, false))).toEqual(
      falha(erroApp('equipe.titularSoPeloAdmin')),
    );
    expect(await salvar(ADMIN, entrada('u-tit2', 'titular', {}, false))).toEqual(sucesso(undefined));
    expect(membro('u-tit2')?.['ativo']).toBe(false);
  });

  it('a recusa da conferência na transação volta como está', async () => {
    const recusar: Pick<RepositorioDeEquipe, 'salvarMembro'> = {
      salvarMembro: async (_entrada, conferir) => conferir([comoNaTela(entrada('u-tit', 'titular', {}))]),
    };
    expect(
      await salvarMembroDaEquipe(recusar, ADMIN, {
        entrada: entrada('u-tit', 'titular', {}, false),
        anterior: null,
        lojasAtivas: [L1],
      }),
    ).toEqual(falha(erroApp('equipe.semTitularAtivo')));
  });

  it('o gerente da loja relê só a equipe da loja aberta; o titular, a equipe toda (D-94, F12-T07)', async () => {
    const lojas: (string | undefined)[] = [];
    const repo: Pick<RepositorioDeEquipe, 'salvarMembro'> = {
      salvarMembro: async (_entrada, _conferir, soDaLoja) => {
        lojas.push(soDaLoja);
        return sucesso(undefined);
      },
    };
    const pedido = { entrada: entrada('u-vend', null, { [L1]: 'vendedor' }), anterior: null, lojasAtivas: [L1] };
    expect(await salvarMembroDaEquipe(repo, quem('u-ger', null, { [L1]: 'gerente' }), pedido)).toEqual(
      sucesso(undefined),
    );
    expect(await salvarMembroDaEquipe(repo, TITULAR, pedido)).toEqual(sucesso(undefined));
    expect(await salvarMembroDaEquipe(repo, quem('u-ger-emp', 'gerente'), pedido)).toEqual(sucesso(undefined));
    expect(lojas).toEqual([L1, undefined, undefined]);
  });
});
