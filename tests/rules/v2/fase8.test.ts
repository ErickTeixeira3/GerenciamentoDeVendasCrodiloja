// Regras v2 da Fase 8 (F8-T09, F8-T11, F8-T12): Planos pelo admin, Configuracoes/alertas na criação da empresa,
// criação/cancelamento/aceite atômico de Convites e bloqueio total de contas sem convite aceito.
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, increment, serverTimestamp, setDoc, Timestamp, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';

import { resolverPermissoes } from '@plataforma/acesso/acesso';

import { documentoValido } from './documentos';
import { sementeDasOperacoes } from './operacoes';
import {
  A,
  ADMIN,
  banco,
  encerrarAmbiente,
  GERENTE_LOJA,
  iniciarAmbiente,
  L1,
  ler,
  SEM_EMPRESA,
  semear,
  TITULAR,
  VENDEDOR,
} from './suporte';

const CONVIDADO_UID = 'u-convidado';
const CONVIDADO_EMAIL = 'convidado@teste.local';

function bancoComEmail(uid: string, email: string) {
  return banco(uid, { email });
}

function audDoc(
  uid: string,
  entidade: string,
  entidadeId: string,
  versao: number,
  acao: string,
  evento: string | null,
  resumo: string,
  alteracoes: Record<string, unknown> | null = null,
) {
  return documentoValido('empresa/Auditoria', {
    uid,
    em: serverTimestamp(),
    entidade,
    entidadeId,
    lojaId: null,
    acao,
    evento,
    versao,
    origem: 'app',
    resumo,
    alteracoes,
    estoqueDelta: null,
    dia: null,
  });
}

beforeAll(() => iniciarAmbiente('fase8'));
afterAll(() => encerrarAmbiente());

describe('regras v2 da Fase 8 (Planos, Convites, AcessoDaPlataforma e alertas)', () => {
  it('Planos: somente admin cria/atualiza plano com Versoes/{v}; titular é negado (F8-T12)', async () => {
    await semear(sementeDasOperacoes());
    const planoDoc = documentoValido('global/Planos', {
      nome: 'Profissional',
      criadoEm: serverTimestamp(),
      criadoPorUid: ADMIN,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: ADMIN,
      versao: 1,
    });
    const versaoDoc = { ...planoDoc, vigenteDesde: serverTimestamp() };

    const dbAdmin = banco(ADMIN);
    const loteAdmin = writeBatch(dbAdmin);
    loteAdmin.set(doc(dbAdmin, 'Planos/pro'), planoDoc);
    loteAdmin.set(doc(dbAdmin, 'Planos/pro/Versoes/1'), versaoDoc);
    await assertSucceeds(loteAdmin.commit());

    const salvoV1 = (await getDoc(doc(dbAdmin, 'Planos/pro'))).data();
    const planoV2 = {
      ...salvoV1,
      nome: 'Profissional Plus',
      versao: 2,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: ADMIN,
    };
    const loteAdminV2 = writeBatch(dbAdmin);
    loteAdminV2.update(doc(dbAdmin, 'Planos/pro'), {
      nome: 'Profissional Plus',
      versao: 2,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: ADMIN,
    });
    loteAdminV2.set(doc(dbAdmin, 'Planos/pro/Versoes/2'), { ...planoV2, vigenteDesde: serverTimestamp() });
    await assertSucceeds(loteAdminV2.commit());

    const dbTit = banco(TITULAR);
    const loteTit = writeBatch(dbTit);
    loteTit.set(doc(dbTit, 'Planos/pro2'), { ...planoDoc, criadoPorUid: TITULAR, atualizadoPorUid: TITULAR });
    loteTit.set(doc(dbTit, 'Planos/pro2/Versoes/1'), {
      ...versaoDoc,
      criadoPorUid: TITULAR,
      atualizadoPorUid: TITULAR,
    });
    await assertFails(loteTit.commit());
  });

  it('AcessoDaPlataforma e Configuracoes/alertas pelo admin (F8-T09, F8-T12)', async () => {
    await semear(sementeDasOperacoes());
    const aud = documentoValido('empresa/Auditoria', {
      uid: ADMIN,
      em: serverTimestamp(),
      entidade: 'AcessoDaPlataforma',
      entidadeId: 'ac-1',
      lojaId: null,
      acao: 'acesso_plataforma',
      evento: 'AcessoDaPlataforma',
      versao: 1,
      origem: 'app',
      resumo: 'Suporte técnico #1',
      alteracoes: null,
      estoqueDelta: null,
      dia: null,
    });
    await assertSucceeds(setDoc(doc(banco(ADMIN), `Empresas/${A}/Auditoria/AcessoDaPlataforma-ac-1-1`), aud));

    const alertasDoc = documentoValido('empresa/Configuracoes/alertas', {
      criadoEm: serverTimestamp(),
      criadoPorUid: ADMIN,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: ADMIN,
      versao: 1,
    });
    const dbAdmin = banco(ADMIN);
    const loteAlertas = writeBatch(dbAdmin);
    loteAlertas.set(doc(dbAdmin, `Empresas/${A}/Configuracoes/alertas`), alertasDoc);
    loteAlertas.set(
      doc(dbAdmin, `Empresas/${A}/Auditoria/ConfiguracoesAlertas-alertas-1`),
      documentoValido('empresa/Auditoria', {
        uid: ADMIN,
        em: serverTimestamp(),
        entidade: 'ConfiguracoesAlertas',
        entidadeId: 'alertas',
        lojaId: null,
        acao: 'criar',
        evento: null,
        versao: 1,
        origem: 'app',
        resumo: 'Alertas inicializados',
        alteracoes: null,
        estoqueDelta: null,
        dia: null,
      }),
    );
    await assertSucceeds(loteAlertas.commit());
    await assertFails(setDoc(doc(banco(VENDEDOR), `Empresas/${A}/Configuracoes/alertas`), alertasDoc));
  });

  it('Convites: gerente da loja cria para vendedor da própria loja; conta sem convite não acessa nada e convidado aceita atomicamente (F8-T11)', async () => {
    await semear(sementeDasOperacoes());

    // Conta recém-criada sem convite não lê nada e não cria membro próprio
    await assertFails(ler(SEM_EMPRESA, `Empresas/${A}/Produtos/prod-1`));
    await assertFails(ler(SEM_EMPRESA, `Empresas/${A}/Lojas/${L1}/Vendas/v1`));
    const permsVend = resolverPermissoes(null, { [L1]: 'vendedor' });
    const membroFake = documentoValido('empresa/Membros', {
      uid: SEM_EMPRESA,
      nome: 'Intruso',
      papelEmpresa: null,
      lojas: { [L1]: 'vendedor' },
      permissoes: { empresa: [...permsVend.empresa], lojas: { [L1]: [...(permsVend.lojas[L1] ?? [])] } },
      ativo: true,
      criadoEm: serverTimestamp(),
      criadoPorUid: SEM_EMPRESA,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: SEM_EMPRESA,
    });
    await assertFails(setDoc(doc(banco(SEM_EMPRESA), `Empresas/${A}/Membros/${SEM_EMPRESA}`), membroFake));

    // Gerente da loja lê membros e cria convite para vendedor na própria loja; vendedor é negado
    await assertSucceeds(ler(GERENTE_LOJA, `Empresas/${A}/Membros/${VENDEDOR}`));
    const expira = Timestamp.fromDate(new Date(Date.now() + 7 * 86_400_000));
    const conviteDoc = documentoValido('empresa/Convites', {
      email: CONVIDADO_EMAIL,
      papelEmpresa: null,
      lojas: { [L1]: 'vendedor' },
      situacao: 'pendente',
      expiraEm: expira,
      criadoEm: serverTimestamp(),
      criadoPorUid: GERENTE_LOJA,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: GERENTE_LOJA,
    });
    const dbGerente = banco(GERENTE_LOJA);
    const criarConvite = (id: string) => {
      const lote = writeBatch(dbGerente);
      lote.set(doc(dbGerente, `Empresas/${A}/Convites/${id}`), conviteDoc);
      lote.set(
        doc(dbGerente, `Empresas/${A}/Auditoria/Convite-${id}-1`),
        audDoc(GERENTE_LOJA, 'Convite', id, 1, 'criar', 'ConviteCriado', 'Convite criado'),
      );
      return lote.commit();
    };
    await assertSucceeds(criarConvite('conv-1'));

    // Vendedor não pode criar convite; gerente cria outro e o cancela
    const dbVendedor = banco(VENDEDOR);
    const loteVend = writeBatch(dbVendedor);
    loteVend.set(doc(dbVendedor, `Empresas/${A}/Convites/conv-vend`), {
      ...conviteDoc,
      criadoPorUid: VENDEDOR,
      atualizadoPorUid: VENDEDOR,
    });
    await assertFails(loteVend.commit());

    await assertSucceeds(criarConvite('conv-cancel'));
    const loteCancel = writeBatch(dbGerente);
    loteCancel.update(doc(dbGerente, `Empresas/${A}/Convites/conv-cancel`), {
      situacao: 'cancelado',
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: GERENTE_LOJA,
      versao: 2,
    });
    loteCancel.set(
      doc(dbGerente, `Empresas/${A}/Auditoria/Convite-conv-cancel-2`),
      audDoc(GERENTE_LOJA, 'Convite', 'conv-cancel', 2, 'cancelar', 'ConviteCancelado', 'Convite cancelado', {
        situacao: { antes: 'pendente', depois: 'cancelado' },
      }),
    );
    await assertSucceeds(loteCancel.commit());

    // Outro e-mail não lê; convidado lê, não consegue escalar papel, e aceita atomicamente
    await assertFails(ler(SEM_EMPRESA, `Empresas/${A}/Convites/conv-1`));
    const dbConvidado = bancoComEmail(CONVIDADO_UID, CONVIDADO_EMAIL);
    await assertSucceeds(getDoc(doc(dbConvidado, `Empresas/${A}/Convites/conv-1`)));

    const aceitarLote = (cid: string, membroDados: Record<string, unknown> | null, comUso = true) => {
      const lote = writeBatch(dbConvidado);
      lote.update(doc(dbConvidado, `Empresas/${A}/Convites/${cid}`), {
        situacao: 'aceito',
        atualizadoEm: serverTimestamp(),
        atualizadoPorUid: CONVIDADO_UID,
        versao: 2,
      });
      lote.set(
        doc(dbConvidado, `Empresas/${A}/Auditoria/Convite-${cid}-2`),
        audDoc(CONVIDADO_UID, 'Convite', cid, 2, 'aceitar', 'ConviteAceito', 'Convite aceito', {
          situacao: { antes: 'pendente', depois: 'aceito' },
        }),
      );
      if (membroDados) {
        lote.set(doc(dbConvidado, `Empresas/${A}/Membros/${CONVIDADO_UID}`), membroDados);
        lote.set(
          doc(dbConvidado, `Empresas/${A}/Auditoria/Membro-${CONVIDADO_UID}-1`),
          audDoc(CONVIDADO_UID, 'Membro', CONVIDADO_UID, 1, 'aceitar_convite', 'MembroCriado', 'Membro', {
            conviteId: cid,
          }),
        );
      }
      if (comUso) {
        lote.set(
          doc(dbConvidado, `Empresas/${A}/Uso/atual`),
          {
            membros: increment(1),
            atualizadoEm: serverTimestamp(),
            ultimaOperacao: `Membro-${CONVIDADO_UID}-1`,
            schemaVersao: 2,
          },
          { merge: true },
        );
      }
      return lote.commit();
    };

    // Tentativa de escalar papel (titular em vez de vendedor) é negada
    const permsTit = resolverPermissoes('titular', {});
    await assertFails(
      aceitarLote(
        'conv-1',
        documentoValido('empresa/Membros', {
          uid: CONVIDADO_UID,
          nome: 'Escalada',
          papelEmpresa: 'titular',
          lojas: {},
          permissoes: { empresa: [...permsTit.empresa], lojas: {} },
          ativo: true,
          criadoEm: serverTimestamp(),
          criadoPorUid: CONVIDADO_UID,
          atualizadoEm: serverTimestamp(),
          atualizadoPorUid: CONVIDADO_UID,
        }),
      ),
    );

    // Aceite legítimo atômico
    await assertSucceeds(
      aceitarLote(
        'conv-1',
        documentoValido('empresa/Membros', {
          uid: CONVIDADO_UID,
          nome: 'Convidado',
          papelEmpresa: null,
          lojas: { [L1]: 'vendedor' },
          permissoes: { empresa: [...permsVend.empresa], lojas: { [L1]: [...(permsVend.lojas[L1] ?? [])] } },
          ativo: true,
          criadoEm: serverTimestamp(),
          criadoPorUid: CONVIDADO_UID,
          atualizadoEm: serverTimestamp(),
          atualizadoPorUid: CONVIDADO_UID,
        }),
      ),
    );

    // Membro já existente não pode marcar outro convite como aceito sem criar membro novo
    await assertSucceeds(criarConvite('conv-dup'));
    await assertFails(aceitarLote('conv-dup', null, false));

    // Empresa encerrada: convidado não lê convite
    const dbAdmin = banco(ADMIN);
    const empAtual = (await getDoc(doc(dbAdmin, `Empresas/${A}`))).data();
    const novaVersao = Number(empAtual?.['versao'] ?? 1) + 1;
    const loteEnc = writeBatch(dbAdmin);
    loteEnc.update(doc(dbAdmin, `Empresas/${A}`), {
      situacao: 'encerrada',
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: ADMIN,
      versao: novaVersao,
    });
    loteEnc.set(
      doc(dbAdmin, `Empresas/${A}/Auditoria/Empresa-${A}-${novaVersao}`),
      audDoc(ADMIN, 'Empresa', A, novaVersao, 'alterar_situacao', 'SituacaoDaEmpresaAlterada', 'Encerrada', {
        situacao: { antes: 'ativa', depois: 'encerrada' },
      }),
    );
    await assertSucceeds(loteEnc.commit());
    await assertFails(getDoc(doc(dbConvidado, `Empresas/${A}/Convites/conv-dup`)));
  });
});
