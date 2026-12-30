// Participações v2 no emulador (F6-T02.b, F6-T02.f): o `collectionGroup` dos `Membros` pelo `uid`, a empresa tirada
// do caminho e as lojas de `situacaoLojas`, com o SDK de verdade e `firestore.rules` v2 ativas. Dados sintéticos.
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  disableNetwork,
  initializeFirestore,
  memoryLocalCache,
  terminate,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { resolverPermissoes } from '@plataforma/acesso/acesso';
import { criarLeituraDasParticipacoesFirestore } from '@plataforma/infra/participacoes/firestore';
import { criarParticipacoesV2 } from '@plataforma/infra/participacoes/v2';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import { criarCaminhosGlobais } from '@plataforma/tenancy/caminhos';
import { configuracaoDoEmulador } from '../../scripts/emu/portas.mjs';
import { emuladorDaInstancia } from '../../scripts/seed/lib/carga.mjs';
import { campos } from '../e2e/suporte/dados';
import { CONTA, limparEmulador, metaV2 } from './suporte';

const { projeto, emuladores } = configuracaoDoEmulador(process.env);
const emulador = emuladorDaInstancia(process.env);
const app = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, 'participacoes-v2');
const db = initializeFirestore(app, { localCache: memoryLocalCache() });
connectFirestoreEmulator(db, emuladores.firestore.host, emuladores.firestore.port, {
  mockUserToken: { sub: CONTA.uid, email: CONTA.email },
});
const appAdmin = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, 'participacoes-v2-admin');
const dbAdmin = initializeFirestore(appAdmin, { localCache: memoryLocalCache() });
connectFirestoreEmulator(dbAdmin, emuladores.firestore.host, emuladores.firestore.port, {
  mockUserToken: { sub: 'admin-teste', plataformaAdmin: true },
});

const REGISTRO = criarRegistroDeColecoes([
  declararColecao('global', 'Empresas', { dono: 'plataforma' }),
  declararColecao('empresa', 'Membros', { dono: 'plataforma' }),
]);
const caminhos = criarCaminhosGlobais(REGISTRO);
const chaves = { membros: 'empresa/Membros', empresas: 'global/Empresas' };
const leitura = criarLeituraDasParticipacoesFirestore(db, caminhos, chaves);
const leituraAdmin = criarLeituraDasParticipacoesFirestore(dbAdmin, caminhos, chaves);

beforeAll(() => undefined);
afterAll(async () => {
  await terminate(db);
  await terminate(dbAdmin);
  await deleteApp(app);
  await deleteApp(appAdmin);
});
beforeEach(() => limparEmulador());

describe('participações v2 no Firestore', () => {
  it('[AF-62 corrigido] sem rede e sem nada no aparelho, a conta não vira "sem acesso": a falha vem com o motivo', async () => {
    const appSemRede = initializeApp({ projectId: projeto, apiKey: 'chave-do-emulador' }, 'participacoes-v2-sem-rede');
    const dbSemRede = initializeFirestore(appSemRede, { localCache: memoryLocalCache() });
    connectFirestoreEmulator(dbSemRede, emuladores.firestore.host, emuladores.firestore.port, {
      mockUserToken: { sub: CONTA.uid, email: CONTA.email },
    });
    try {
      const fonte = (admin: boolean) =>
        criarParticipacoesV2(criarLeituraDasParticipacoesFirestore(dbSemRede, caminhos, chaves), () =>
          Promise.resolve(admin),
        );
      await disableNetwork(dbSemRede);
      for (const admin of [false, true]) {
        expect(await fonte(admin).daConta(CONTA.uid)).toMatchObject({
          ok: false,
          erro: { codigo: 'rede.indisponivel' },
        });
      }
    } finally {
      await terminate(dbSemRede);
      await deleteApp(appSemRede);
    }
  });

  it('acha os membros da conta em várias empresas, com as lojas da empresa onde tem papel na empresa', async () => {
    const membro = (papelEmpresa: 'titular' | null, lojas: Record<string, 'vendedor'>) => ({
      ...metaV2(),
      uid: CONTA.uid,
      nome: 'Equipe',
      papelEmpresa,
      lojas,
      permissoes: resolverPermissoes(papelEmpresa, lojas),
      ativo: true,
    });
    await emulador.gravar([
      { caminho: 'Empresas/emp1', fields: campos({ ...metaV2(), situacaoLojas: { principal: 'ativa' } } as never) },
      { caminho: `Empresas/emp1/Membros/${CONTA.uid}`, fields: campos(membro('titular', {}) as never) },
      { caminho: `Empresas/emp2/Membros/${CONTA.uid}`, fields: campos(membro(null, { l9: 'vendedor' }) as never) },
      { caminho: 'Empresas/emp2/Membros/outra', fields: campos({ ...membro('titular', {}), uid: 'outra' } as never) },
    ]);

    const r = await criarParticipacoesV2(leitura, () => Promise.resolve(false)).daConta(CONTA.uid);
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(r.valor.participacoes.map((p) => [p.empresaId, p.papelEmpresa])).toEqual([
      ['crodiloja', 'titular'],
      ['emp1', 'titular'],
      ['emp2', null],
    ]);
    expect(r.valor.lojasPorEmpresa).toEqual({ crodiloja: ['principal'], emp1: ['principal'] });
    expect((await leituraAdmin.empresas()).map((e) => e.id).sort()).toEqual(['crodiloja', 'emp1']);
  });
});
