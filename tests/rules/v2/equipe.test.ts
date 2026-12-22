// O titular nas regras v2 (F12-T03; AF-16, D-93): só o admin da plataforma mexe no titular. Ninguém da empresa cria
// um titular, promove alguém a titular, muda ou desativa um titular (nem um titular a mais, de dado antigo), e nenhum
// convite leva o papel de titular. O titular continua mexendo no resto da equipe. Membros de outra empresa são negados.
import { doc, increment, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { resolverPermissoes } from '@plataforma/acesso/acesso';

import { documentoValido } from './documentos';
import { op, proprios, sementeDasOperacoes } from './operacoes';
import {
  A,
  ADMIN,
  auditoria,
  banco,
  conferir,
  encerrarAmbiente,
  escreverEntidade,
  GERENTE_EMPRESA,
  gravarEntidade,
  iniciarAmbiente,
  L1,
  membro,
  semear,
  semente,
  TITULAR,
  TITULAR_B,
} from './suporte';

const TITULAR_ANTIGO = 'titular-antigo';
const CONVIDADO = 'u-convidado';
const EMAIL = 'convidado@teste.local';
const AGORA = new Date();

/** Um convite pendente gravado antes da D-93 (dado antigo). */
const conviteAntigo = (papelEmpresa: 'titular' | null) =>
  documentoValido('empresa/Convites', {
    criadoEm: AGORA,
    criadoPorUid: 'semente',
    atualizadoEm: AGORA,
    atualizadoPorUid: 'semente',
    versao: 1,
    schemaVersao: 2,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
    email: EMAIL,
    papelEmpresa,
    lojas: papelEmpresa === null ? { [L1]: 'vendedor' } : {},
    situacao: 'pendente',
    expiraEm: Timestamp.fromDate(new Date(Date.now() + 7 * 86_400_000)),
  });

beforeAll(() => iniciarAmbiente('equipe'));
afterAll(() => encerrarAmbiente());
beforeEach(() =>
  semear({
    ...sementeDasOperacoes(),
    // Um segundo titular de dado antigo (antes da D-93): só o admin o corrige.
    [`Empresas/${A}/Membros/${TITULAR_ANTIGO}`]: membro(TITULAR_ANTIGO, 'titular', {}),
    [`Empresas/${A}/Convites/conv-titular`]: conviteAntigo('titular'),
    [`Empresas/${A}/Convites/conv-vendedor`]: conviteAntigo(null),
  }),
);

const membroDe = (uid: string) => `Empresas/${A}/Membros/${uid}`;

/** Muda o papel ou a situação de um membro da semente. */
const mudarMembro = (uid: string, alvo: string, dados: Record<string, unknown>, uso?: number) =>
  gravarEntidade({
    uid,
    caminho: membroDe(alvo),
    entidade: 'Membro',
    id: alvo,
    lojaId: null,
    dados,
    anterior: (semente()[membroDe(alvo)] ?? membro(alvo, 'titular', {})) as Record<string, unknown>,
    ...(uso !== undefined ? { uso: { campo: 'membros', delta: uso } } : {}),
  });

const viraTitular = { papelEmpresa: 'titular', permissoes: resolverPermissoes('titular', {}) };

const criarConvite = (uid: string, papelEmpresa: 'titular' | 'gerente' | null, id = 'conv-novo') =>
  gravarEntidade({
    uid,
    caminho: `Empresas/${A}/Convites/${id}`,
    entidade: 'Convite',
    id,
    lojaId: null,
    dados: {
      email: 'convidado@teste.local',
      papelEmpresa,
      lojas: papelEmpresa === null ? { [L1]: 'vendedor' } : {},
      situacao: 'pendente',
      expiraEm: Timestamp.fromDate(new Date(Date.now() + 7 * 86_400_000)),
    },
  });

describe('só o admin mexe no titular (D-93)', () => {
  it('criar um titular: o titular é negado; o admin passa', async () => {
    await conferir('titular', false, op.criarMembro(TITULAR, 'titular', {}, 'titular-novo'));
    await conferir('admin', true, op.criarMembro(ADMIN, 'titular', {}, 'titular-novo'));
  });

  it('promover o gerente da empresa a titular: o titular é negado; o admin passa', async () => {
    await conferir('titular', false, mudarMembro(TITULAR, GERENTE_EMPRESA, viraTitular));
    await conferir('admin', true, mudarMembro(ADMIN, GERENTE_EMPRESA, viraTitular));
  });

  it('desativar ou rebaixar um titular: o titular e o gerente da empresa são negados; o admin passa', async () => {
    await conferir('titular desativa', false, mudarMembro(TITULAR, TITULAR_ANTIGO, { ativo: false }, -1));
    await conferir(
      'titular rebaixa',
      false,
      mudarMembro(TITULAR, TITULAR_ANTIGO, { papelEmpresa: 'gerente', permissoes: resolverPermissoes('gerente', {}) }),
    );
    await conferir('gerente da empresa', false, mudarMembro(GERENTE_EMPRESA, TITULAR_ANTIGO, { ativo: false }, -1));
    await conferir('admin', true, mudarMembro(ADMIN, TITULAR_ANTIGO, { ativo: false }, -1));
  });

  it('o titular continua mexendo no gerente da empresa', async () => {
    await conferir('nome do gerente', true, mudarMembro(TITULAR, GERENTE_EMPRESA, { nome: 'Outro nome' }));
  });
});

describe('nenhum convite leva o titular (D-93)', () => {
  it('o convite de titular é negado a todos, inclusive ao admin; o de gerente da empresa passa', async () => {
    await conferir('titular', false, criarConvite(TITULAR, 'titular'));
    await conferir('admin', false, criarConvite(ADMIN, 'titular'));
    await conferir('gerente da empresa pelo titular', true, criarConvite(TITULAR, 'gerente'));
  });
});

describe('outros membros', () => {
  it('o titular de outra empresa não cria titular nem convite na empresa A', async () => {
    await conferir('membro', false, op.criarMembro(TITULAR_B, 'titular', {}, 'titular-novo'));
    await conferir('convite', false, criarConvite(TITULAR_B, null));
  });
});

/** O aceite como o app grava: o convite aceito, o membro com os papéis do convite, a auditoria com o convite e o uso. */
function aceitar(cid: string, papelEmpresa: 'titular' | null) {
  const db = banco(CONVIDADO, { email: EMAIL });
  const lote = writeBatch(db);
  const convite = conviteAntigo(papelEmpresa);
  escreverEntidade(lote, db, {
    uid: CONVIDADO,
    caminho: `Empresas/${A}/Convites/${cid}`,
    entidade: 'Convite',
    id: cid,
    lojaId: null,
    dados: { situacao: 'aceito' },
    anterior: convite,
    acao: 'aceitar',
  });
  lote.set(doc(db, `Empresas/${A}/Membros/${CONVIDADO}`), {
    ...proprios(membro(CONVIDADO, papelEmpresa, convite['lojas'] as Record<string, 'vendedor'>)),
    criadoEm: serverTimestamp(),
    criadoPorUid: CONVIDADO,
    atualizadoEm: serverTimestamp(),
    atualizadoPorUid: CONVIDADO,
    versao: 1,
    schemaVersao: 2,
    excluido: false,
    excluidoEm: null,
    excluidoPorUid: null,
  });
  lote.set(doc(db, `Empresas/${A}/Auditoria/Membro-${CONVIDADO}-1`), {
    ...auditoria({
      uid: CONVIDADO,
      entidade: 'Membro',
      id: CONVIDADO,
      versao: 1,
      lojaId: null,
      acao: 'aceitar_convite',
    }),
    alteracoes: { conviteId: cid },
  });
  lote.update(doc(db, `Empresas/${A}/Uso/atual`), {
    membros: increment(1),
    atualizadoEm: serverTimestamp(),
    ultimaOperacao: `Membro-${CONVIDADO}-1`,
  });
  return lote.commit();
}

describe('o aceite não cria um titular (D-93)', () => {
  it('o convite antigo de titular não é aceito; o de vendedor é', async () => {
    await conferir('convite de titular', false, aceitar('conv-titular', 'titular'));
    await conferir('convite de vendedor', true, aceitar('conv-vendedor', null));
  });
});
