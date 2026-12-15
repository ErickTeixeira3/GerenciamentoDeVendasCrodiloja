// Participações v2 no emulador (F6-T02.b): o `collectionGroup` dos `Membros` pelo `uid`, a empresa tirada do caminho
// e as lojas de `situacaoLojas`, com o SDK de verdade. Dados sintéticos, no layout `empresas`.
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  doc,
  initializeFirestore,
  memoryLocalCache,
  setDoc,
  terminate,
} from 'firebase/firestore';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarLeituraDasParticipacoesFirestore } from '@plataforma/infra/participacoes/firestore';
import { criarParticipacoesV2 } from '@plataforma/infra/participacoes/v2';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import { criarCaminhosGlobais } from '@plataforma/tenancy/caminhos';
import { configuracaoDoEmulador } from '../../scripts/emu/portas.mjs';
import { CONTA, limparEmulador } from './suporte';

const { projeto, emuladores } = configuracaoDoEmulador(process.env);
const app = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, 'participacoes-v2');
const db = initializeFirestore(app, { localCache: memoryLocalCache() });
connectFirestoreEmulator(db, emuladores.firestore.host, emuladores.firestore.port, {
  mockUserToken: { sub: CONTA.uid, email: CONTA.email },
});
const caminhos = criarCaminhosGlobais(
  criarRegistroDeColecoes([
    declararColecao('global', 'Empresas', { dono: 'plataforma' }),
    declararColecao('empresa', 'Membros', { dono: 'plataforma' }),
  ]),
);
const leitura = criarLeituraDasParticipacoesFirestore(db, caminhos, {
  membros: 'empresa/Membros',
  empresas: 'global/Empresas',
});

afterAll(async () => {
  await terminate(db);
  await deleteApp(app);
});
beforeEach(() => limparEmulador());

describe('participações v2 no Firestore', () => {
  it('acha os membros da conta em duas empresas, com as lojas da empresa onde tem papel na empresa', async () => {
    const membro = (papelEmpresa: 'titular' | null, lojas: Record<string, 'vendedor'>) => ({
      uid: CONTA.uid,
      nome: 'Equipe',
      papelEmpresa,
      lojas,
      permissoes: resolverPermissoes(papelEmpresa, lojas),
      ativo: true,
    });
    await setDoc(doc(db, 'Empresas/emp1'), { situacaoLojas: { principal: 'ativa' } });
    await setDoc(doc(db, 'Empresas/emp1/Membros', CONTA.uid), membro('titular', {}));
    await setDoc(doc(db, 'Empresas/emp2/Membros', CONTA.uid), membro(null, { l9: 'vendedor' }));
    await setDoc(doc(db, 'Empresas/emp2/Membros/outra'), { ...membro('titular', {}), uid: 'outra' });

    const r = await criarParticipacoesV2(leitura, () => Promise.resolve(false)).daConta(CONTA.uid);
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(r.valor.participacoes.map((p) => [p.empresaId, p.papelEmpresa])).toEqual([
      ['emp1', 'titular'],
      ['emp2', null],
    ]);
    expect(r.valor.lojasPorEmpresa).toEqual({ emp1: ['principal'] });
    expect(await leitura.empresas()).toEqual([{ id: 'emp1', dados: { situacaoLojas: { principal: 'ativa' } } }]);
  });
});
