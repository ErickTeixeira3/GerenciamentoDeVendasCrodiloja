// Regras de contenção publicadas em produção (R-0006): só as 3 contas da equipe acessam o banco, e
// ninguém exclui documentos. Valem até as regras v2 (F6-T06). Rodam no emulador: `npm run test:rules`.
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { configuracaoDoEmulador } from '../../scripts/emu/portas.mjs';

// Os mesmos uids de `firestore.rules`.
const CONTAS_DA_EQUIPE = [
  'Lul5uQB8UNNxoDjoSF8DfjFKvUE3',
  'fnJCZrjfmma5cxMYS1PeC4bRq3b2',
  'wItVVPfRweVF1eItgSFnXQOW1qk1',
];
const CONTA_DESCONHECIDA = 'conta-fora-da-equipe';

let ambiente: RulesTestEnvironment;

beforeAll(async () => {
  const { projeto, emuladores } = configuracaoDoEmulador(process.env);
  ambiente = await initializeTestEnvironment({
    projectId: projeto,
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: emuladores.firestore.host,
      port: emuladores.firestore.port,
    },
  });
});

afterAll(() => ambiente.cleanup());

beforeEach(async () => {
  await ambiente.clearFirestore();
  await ambiente.withSecurityRulesDisabled(async (contexto) => {
    const db = contexto.firestore();
    await db.doc('Produtos/p1').set({ nome: 'Produto', precoCentavos: 1000 });
    await db.doc('Vendas/v1/Itens/i1').set({ quantidade: 1 });
  });
});

describe('regras de contenção (R-0006)', () => {
  it('negam tudo a quem não está autenticado', async () => {
    const db = ambiente.unauthenticatedContext().firestore();
    await assertFails(db.doc('Produtos/p1').get());
    await assertFails(db.collection('Produtos').get());
    await assertFails(db.doc('Produtos/p2').set({ nome: 'x' }));
  });

  it('negam tudo a uma conta fora da equipe', async () => {
    const db = ambiente.authenticatedContext(CONTA_DESCONHECIDA).firestore();
    await assertFails(db.doc('Produtos/p1').get());
    await assertFails(db.collection('Produtos').get());
    await assertFails(db.doc('Produtos/p2').set({ nome: 'x' }));
    await assertFails(db.doc('Produtos/p1').update({ nome: 'y' }));
  });

  it.each(CONTAS_DA_EQUIPE)('deixam a conta %s ler, criar e alterar', async (uid) => {
    const db = ambiente.authenticatedContext(uid).firestore();
    await assertSucceeds(db.doc('Produtos/p1').get());
    await assertSucceeds(db.collection('Produtos').get());
    await assertSucceeds(db.doc(`Produtos/novo-${uid}`).set({ nome: 'x' }));
    await assertSucceeds(db.doc('Produtos/p1').update({ nome: 'y' }));
  });

  it('valem também para subcoleções', async () => {
    const daEquipe = ambiente.authenticatedContext(CONTAS_DA_EQUIPE[0] ?? '').firestore();
    const deFora = ambiente.authenticatedContext(CONTA_DESCONHECIDA).firestore();
    await assertSucceeds(daEquipe.doc('Vendas/v1/Itens/i1').get());
    await assertFails(deFora.doc('Vendas/v1/Itens/i1').get());
  });

  it('Sistema/app (F4-T03.d, D-44): qualquer conta logada lê; sem login, não; de fora da equipe, não grava', async () => {
    await ambiente.withSecurityRulesDisabled(async (contexto) => {
      await contexto.firestore().doc('Sistema/app').set({ versaoMinimaApp: '1.0.0' });
    });
    const deFora = ambiente.authenticatedContext(CONTA_DESCONHECIDA).firestore();
    await assertSucceeds(deFora.doc('Sistema/app').get());
    await assertFails(deFora.doc('Sistema/app').set({ versaoMinimaApp: '0.0.0' }));
    await assertFails(deFora.doc('Sistema/outro').get());
    await assertFails(ambiente.unauthenticatedContext().firestore().doc('Sistema/app').get());
    await assertSucceeds(
      ambiente
        .authenticatedContext(CONTAS_DA_EQUIPE[0] ?? '')
        .firestore()
        .doc('Sistema/app')
        .get(),
    );
  });

  it('negam a exclusão até para a equipe', async () => {
    for (const uid of CONTAS_DA_EQUIPE) {
      const db = ambiente.authenticatedContext(uid).firestore();
      await assertFails(db.doc('Produtos/p1').delete());
      await assertFails(db.doc('Vendas/v1/Itens/i1').delete());
    }
  });
});
