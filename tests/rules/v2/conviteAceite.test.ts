// Aceite do convite nas regras (F12-T05; AF-19, D-90, F8-T11): só a conta com o e-mail do convite aceita, com o papel
// e as lojas do convite, um convite pendente e no prazo, e só quem ainda não é membro da empresa. Uma conta de outra
// empresa e um membro de outra loja da mesma empresa são negados. Com o cadastro público desligado (D-90, opção a), o
// admin cria a conta pelo console do Firebase, que não a cria com o e-mail verificado: o aceite não exige
// `email_verified`, que passa a ser exigido quando o cadastro for religado (opção b, depois do Enforce do App Check).
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, increment, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { resolverPermissoes } from '@plataforma/acesso/acesso';

import { documentoValido } from './documentos';
import {
  A,
  banco,
  encerrarAmbiente,
  GERENTE_LOJA,
  iniciarAmbiente,
  L1,
  L2,
  semear,
  VENDEDOR_B,
  VENDEDOR_L2,
} from './suporte';

const CONVIDADO = 'u-convidado';
const EMAIL = 'convidado@teste.local';
const DIA = 86_400_000;

function convite(o: { situacao?: string; expiraEm?: Date } = {}) {
  const ontem = Timestamp.fromDate(new Date(Date.now() - DIA));
  return documentoValido('empresa/Convites', {
    email: EMAIL,
    papelEmpresa: null,
    lojas: { [L1]: 'vendedor' },
    situacao: o.situacao ?? 'pendente',
    expiraEm: Timestamp.fromDate(o.expiraEm ?? new Date(Date.now() + 7 * DIA)),
    criadoEm: ontem,
    criadoPorUid: GERENTE_LOJA,
    atualizadoEm: ontem,
    atualizadoPorUid: GERENTE_LOJA,
    versao: 1,
  });
}

function auditoriaDoAceite(
  uid: string,
  entidade: string,
  id: string,
  versao: number,
  acao: string,
  evento: string,
  alteracoes: Record<string, unknown>,
) {
  return documentoValido('empresa/Auditoria', {
    uid,
    em: serverTimestamp(),
    entidade,
    entidadeId: id,
    lojaId: null,
    acao,
    evento,
    versao,
    origem: 'app',
    resumo: evento,
    alteracoes,
    estoqueDelta: null,
    dia: null,
  });
}

interface Aceite {
  readonly uid?: string;
  readonly token?: Record<string, unknown>;
  readonly conviteId?: string;
  readonly papelEmpresa?: 'gerente' | null;
  readonly lojas?: Record<string, 'gerente' | 'vendedor'>;
}

/** O lote do aceite, como o app grava: o convite aceito, o membro novo, as duas auditorias e o uso. */
function aceitar(o: Aceite = {}) {
  const uid = o.uid ?? CONVIDADO;
  const cid = o.conviteId ?? 'conv-1';
  const papelEmpresa = o.papelEmpresa ?? null;
  const lojas = o.lojas ?? { [L1]: 'vendedor' };
  const db = banco(uid, o.token ?? { email: EMAIL });
  const lote = writeBatch(db);
  lote.update(doc(db, `Empresas/${A}/Convites/${cid}`), {
    situacao: 'aceito',
    atualizadoEm: serverTimestamp(),
    atualizadoPorUid: uid,
    versao: 2,
  });
  lote.set(
    doc(db, `Empresas/${A}/Auditoria/Convite-${cid}-2`),
    auditoriaDoAceite(uid, 'Convite', cid, 2, 'aceitar', 'ConviteAceito', {
      situacao: { antes: 'pendente', depois: 'aceito' },
    }),
  );
  lote.set(
    doc(db, `Empresas/${A}/Membros/${uid}`),
    documentoValido('empresa/Membros', {
      uid,
      nome: 'Convidado',
      papelEmpresa,
      lojas,
      permissoes: resolverPermissoes(papelEmpresa, lojas),
      ativo: true,
      criadoEm: serverTimestamp(),
      criadoPorUid: uid,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: uid,
    }),
  );
  lote.set(
    doc(db, `Empresas/${A}/Auditoria/Membro-${uid}-1`),
    auditoriaDoAceite(uid, 'Membro', uid, 1, 'aceitar_convite', 'MembroCriado', { conviteId: cid }),
  );
  lote.set(
    doc(db, `Empresas/${A}/Uso/atual`),
    { membros: increment(1), atualizadoEm: serverTimestamp(), ultimaOperacao: `Membro-${uid}-1`, schemaVersao: 2 },
    { merge: true },
  );
  return lote.commit();
}

beforeAll(() => iniciarAmbiente('convite-aceite'));
afterAll(() => encerrarAmbiente());
beforeEach(() =>
  semear({
    [`Empresas/${A}/Convites/conv-1`]: convite(),
    [`Empresas/${A}/Convites/conv-expirado`]: convite({ expiraEm: new Date(Date.now() - DIA) }),
    [`Empresas/${A}/Convites/conv-cancelado`]: convite({ situacao: 'cancelado' }),
  }),
);

describe('aceite do convite (F12-T05, D-90)', () => {
  it('a conta com o e-mail do convite aceita, com o papel e as lojas dele', async () => {
    await assertSucceeds(aceitar());
  });

  it('o e-mail é comparado sem diferenciar maiúsculas', async () => {
    await assertSucceeds(aceitar({ token: { email: 'Convidado@Teste.Local' } }));
  });

  it('a conta criada pelo admin sem o e-mail verificado aceita (D-90, opção a: cadastro público desligado)', async () => {
    await assertSucceeds(aceitar({ token: { email: EMAIL, email_verified: false } }));
  });

  it('outra conta não aceita: outro e-mail, ou sem e-mail', async () => {
    await assertFails(aceitar({ token: { email: 'outra@teste.local' } }));
    await assertFails(aceitar({ token: {} }));
  });

  it('um convite vencido ou cancelado não é aceito', async () => {
    await assertFails(aceitar({ conviteId: 'conv-expirado' }));
    await assertFails(aceitar({ conviteId: 'conv-cancelado' }));
  });

  it('o aceite não muda o papel nem as lojas do convite', async () => {
    await assertFails(aceitar({ lojas: { [L1]: 'gerente' } }));
    await assertFails(aceitar({ lojas: { [L2]: 'vendedor' } }));
    await assertFails(aceitar({ lojas: { [L1]: 'vendedor', [L2]: 'vendedor' } }));
    await assertFails(aceitar({ papelEmpresa: 'gerente', lojas: {} }));
  });

  it('uma conta de outra empresa, com o próprio e-mail, não aceita o convite desta', async () => {
    await assertFails(aceitar({ uid: VENDEDOR_B, token: { email: 'vendedor-b@teste.local' } }));
  });

  it('um membro de outra loja da mesma empresa não amplia o próprio papel pelo convite, nem com o e-mail dele', async () => {
    await assertFails(aceitar({ uid: VENDEDOR_L2, token: { email: EMAIL } }));
  });
});
