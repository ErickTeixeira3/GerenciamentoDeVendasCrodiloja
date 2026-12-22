// Equipe no emulador (F12-T03; AF-16, plano §5.3 item 6, D-93): o caso de uso `salvarMembroDaEquipe` confere as
// invariantes contra os membros lidos na transação da gravação, com `firestore.rules` v2. Um caso por invariante; a
// recusa não grava nada. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  ACOES_DA_PLATAFORMA,
  montarAcoes,
  resolverPermissoes,
  SEM_PERMISSOES,
  type PapelDaEmpresa,
  type PapelDaLoja,
} from '@plataforma/acesso/acesso';
import { salvarMembroDaEquipe, type QuemMexeNaEquipe } from '@modulos/equipe/aplicacao/salvarMembro';

import { CONTA, EMPRESA, criarAparelho, limparEmulador, metaV2, type Aparelho } from './suporte';

const ACOES = montarAcoes(ACOES_DA_PLATAFORMA).congelar();
const LOJAS_ATIVAS = ['principal'];

/** O titular da semente, sem a claim de admin. */
const TITULAR: QuemMexeNaEquipe = {
  ator: { admin: false, permissoes: resolverPermissoes('titular', {}) },
  uid: CONTA.uid,
  lojaId: 'principal',
  acoes: ACOES,
};
/** A mesma conta com a claim `plataformaAdmin` (o aparelho `adm`). */
const ADMIN: QuemMexeNaEquipe = { ...TITULAR, ator: { admin: true, permissoes: SEM_PERMISSOES } };

let a: Aparelho;
let adm: Aparelho;
beforeAll(() => {
  a = criarAparelho();
  adm = criarAparelho(undefined, { admin: true });
});
afterAll(async () => {
  await a.encerrar();
  await adm.encerrar();
});
beforeEach(async () => {
  await a.comRede();
  await adm.comRede();
  await limparEmulador();
});

const entrada = (
  uid: string,
  papelEmpresa: PapelDaEmpresa | null,
  lojas: Record<string, PapelDaLoja>,
  ativo = true,
) => ({ uid, nome: uid, papelEmpresa, lojas, ativo });

/** Um membro gravado direto no servidor (como outro aparelho ou um dado antigo). */
const noServidor = (
  uid: string,
  papelEmpresa: PapelDaEmpresa | null,
  lojas: Record<string, PapelDaLoja>,
  ativo = true,
) =>
  a.semear(`${EMPRESA}/Membros/${uid}`, {
    ...metaV2(),
    uid,
    nome: uid,
    papelEmpresa,
    lojas,
    permissoes: resolverPermissoes(papelEmpresa, lojas),
    ativo,
  });

const salvar = (aparelho: Aparelho, quem: QuemMexeNaEquipe, e: ReturnType<typeof entrada>) =>
  salvarMembroDaEquipe(aparelho.sessao.repositorios.equipe, quem, {
    entrada: e,
    anterior: null,
    lojasAtivas: LOJAS_ATIVAS,
  });

describe('F12-T03 · as invariantes da equipe no caso de uso, numa transação (AF-16, D-93)', () => {
  it('quando tudo confere, grava o membro, a auditoria e o uso', async () => {
    expect(await salvar(a, TITULAR, entrada('u-vend', null, { principal: 'vendedor' }))).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(await a.ler(`${EMPRESA}/Membros/u-vend`)).toMatchObject({ ativo: true, lojas: { principal: 'vendedor' } });
    expect(await a.ler(`${EMPRESA}/Auditoria/Membro-u-vend-1`)).toMatchObject({ acao: 'criar', lojaId: null });
    expect((await a.ler(`${EMPRESA}/Uso/atual`))?.['membros']).toBe(2);
  });

  it('um titular só: o admin não cria um segundo titular', async () => {
    expect(await salvar(adm, ADMIN, entrada('u-outro', 'titular', {}))).toMatchObject({
      ok: false,
      erro: { codigo: 'equipe.maisDeUmTitular' },
    });
    expect(await a.ler(`${EMPRESA}/Membros/u-outro`)).toBeNull();
    expect((await a.ler(`${EMPRESA}/Uso/atual`))?.['membros']).toBe(1);
  });

  it('um titular ativo: o admin não desativa o único titular', async () => {
    expect(await salvar(adm, ADMIN, entrada(CONTA.uid, 'titular', {}, false))).toMatchObject({
      ok: false,
      erro: { codigo: 'equipe.semTitularAtivo' },
    });
    expect((await a.ler(`${EMPRESA}/Membros/${CONTA.uid}`))?.['ativo']).toBe(true);
  });

  it('a loja ativa não perde quem a administre, pelo que está no servidor (e não na tela)', async () => {
    // Dado antigo: o titular inativo, e o gerente da loja é o único que a administra.
    await noServidor(CONTA.uid, 'titular', {}, false);
    await noServidor('u-ger', null, { principal: 'gerente' });
    // A tela ainda mostra o u-ger como vendedor; a transação lê o servidor.
    const r = await salvarMembroDaEquipe(adm.sessao.repositorios.equipe, ADMIN, {
      entrada: entrada('u-ger', null, { principal: 'vendedor' }),
      anterior: {
        ...entrada('u-ger', null, { principal: 'vendedor' }),
        permissoes: resolverPermissoes(null, { principal: 'vendedor' }),
        versao: 1,
      },
      lojasAtivas: LOJAS_ATIVAS,
    });
    expect(r).toMatchObject({ ok: false, erro: { codigo: 'equipe.lojaSemGestor', detalhes: { lojaId: 'principal' } } });
    // Com o titular inativo, só o admin lê a equipe.
    expect((await adm.ler(`${EMPRESA}/Membros/u-ger`))?.['lojas']).toEqual({ principal: 'gerente' });
  });

  it('o titular não cria outro titular (D-93): a recusa vem antes de gravar', async () => {
    expect(await salvar(a, TITULAR, entrada('u-novo', 'titular', {}))).toMatchObject({
      ok: false,
      erro: { codigo: 'equipe.titularSoPeloAdmin' },
    });
    expect(await a.ler(`${EMPRESA}/Membros/u-novo`)).toBeNull();
  });

  it('um titular antigo a mais não trava a equipe; só o admin o desativa', async () => {
    await noServidor('u-t2', 'titular', {});
    await noServidor('u-vend', null, { principal: 'vendedor' });
    expect(await salvar(a, TITULAR, entrada('u-vend', null, { principal: 'gerente' }))).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(await salvar(a, TITULAR, entrada('u-t2', 'titular', {}, false))).toMatchObject({
      ok: false,
      erro: { codigo: 'equipe.titularSoPeloAdmin' },
    });
    expect(await salvar(adm, ADMIN, entrada('u-t2', 'titular', {}, false))).toEqual({ ok: true, valor: undefined });
    expect((await a.ler(`${EMPRESA}/Membros/u-t2`))?.['ativo']).toBe(false);
  });
});

describe('F12-T07 · o gerente da loja lê e grava só a equipe da loja (AF-24, D-94)', () => {
  /** A conta do aparelho como gerente da loja principal (as regras decidem pelo membro gravado). */
  const GERENTE_DA_LOJA: QuemMexeNaEquipe = {
    ...TITULAR,
    ator: { admin: false, permissoes: resolverPermissoes(null, { principal: 'gerente' }) },
  };

  it('lista pela loja, grava o vendedor dela e não toca no de outra loja', async () => {
    await noServidor(CONTA.uid, null, { principal: 'gerente' });
    await noServidor('u-tit', 'titular', {});
    await noServidor('u-vend', null, { principal: 'vendedor' });
    await noServidor('u-vend-filial', null, { filial: 'vendedor' });
    const repo = a.sessao.repositorios.equipe;

    expect(await repo.listarMembros()).toMatchObject({ ok: false, erro: { codigo: 'acesso.negado' } });
    const daLoja = await repo.listarMembros('principal');
    expect(daLoja.ok ? daLoja.valor.map((m) => m.uid).sort() : []).toEqual([CONTA.uid, 'u-vend'].sort());

    expect(await salvar(a, GERENTE_DA_LOJA, entrada('u-novo', null, { principal: 'vendedor' }))).toEqual({
      ok: true,
      valor: undefined,
    });
    expect((await adm.ler(`${EMPRESA}/Membros/u-novo`))?.['lojas']).toEqual({ principal: 'vendedor' });

    // O vendedor de outra loja não é lido; a gravação por cima dele é recusada pelas regras.
    expect(await salvar(a, GERENTE_DA_LOJA, entrada('u-vend-filial', null, { principal: 'vendedor' }))).toMatchObject({
      ok: false,
    });
    expect((await adm.ler(`${EMPRESA}/Membros/u-vend-filial`))?.['lojas']).toEqual({ filial: 'vendedor' });
  });
});
