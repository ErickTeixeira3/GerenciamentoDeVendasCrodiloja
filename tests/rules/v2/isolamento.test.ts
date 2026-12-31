// Isolamento nas regras v2 (F6-T06.b; D-25, D-56, AGENTS.md §2.13; plano §5.5): toda coleção declarada, lida e
// gravada por quem é de fora. Um documento válido de cada coleção fica na empresa A, loja 1; o titular da A lê
// (o controle positivo), e são negados: o membro de outra empresa, a conta sem empresa, a conta sem login, o membro
// inativo e, nas coleções da loja, o vendedor de outra loja da mesma empresa. As reservadas negam até o titular e o
// admin. Uma coleção nova entra aqui sozinha, pelas declarações.
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';

import { COLECOES_DECLARADAS } from '@app/modulos';
import { chaveDaColecao } from '@plataforma/registros/colecoes';

import { documentoValido } from './documentos';
import {
  ADMIN,
  banco,
  caminhos,
  encerrarAmbiente,
  INATIVO,
  iniciarAmbiente,
  ler,
  SEM_EMPRESA,
  semear,
  TITULAR,
  TITULAR_B,
  VENDEDOR_B,
  VENDEDOR_L2,
} from './suporte';

const daEmpresa = COLECOES_DECLARADAS.filter((d) => d.escopo !== 'global');
const caminhoDe = (chave: string, escopo: string) => {
  const c = caminhos();
  const declaracao = COLECOES_DECLARADAS.find((d) => chaveDaColecao(d) === chave);
  if (declaracao?.documento) return c.documento(chave);
  // O id do membro é a conta; nos outros, um id qualquer.
  return c.documento(chave, chave === 'empresa/Membros' ? 'membro-x' : `doc-${escopo}`);
};

beforeAll(async () => {
  await iniciarAmbiente('isolamento');
  const ajustes: Record<string, Record<string, unknown>> = {};
  for (const d of daEmpresa) {
    const chave = chaveDaColecao(d);
    ajustes[caminhoDe(chave, d.escopo)] = d.reservada ? { qualquer: 1 } : documentoValido(chave);
  }
  await semear(ajustes);
});
afterAll(() => encerrarAmbiente());

const caminhoDaDeclaracao = (d: (typeof daEmpresa)[number]) => caminhoDe(chaveDaColecao(d), d.escopo);
const reservadas = daEmpresa.filter((d) => d.reservada);
const abertas = daEmpresa.filter((d) => !d.reservada);
const daLoja = abertas.filter((d) => d.escopo === 'loja');

describe('isolamento: toda coleção da empresa e da loja', () => {
  for (const d of reservadas) {
    it(`${chaveDaColecao(d)} (reservada): nem o titular nem o admin leem ou gravam`, async () => {
      await assertFails(ler(TITULAR, caminhoDaDeclaracao(d)));
      await assertFails(ler(ADMIN, caminhoDaDeclaracao(d)));
      await assertFails(setDoc(doc(banco(TITULAR), caminhoDaDeclaracao(d)), { qualquer: 2 }));
    });
  }

  for (const d of abertas) {
    const chave = chaveDaColecao(d);
    it(`${chave}: o titular lê; outra empresa, sem empresa, sem login e inativo, não`, async () => {
      const caminho = caminhoDaDeclaracao(d);
      await assertSucceeds(ler(TITULAR, caminho));
      await assertFails(ler(TITULAR_B, caminho));
      await assertFails(ler(VENDEDOR_B, caminho));
      await assertFails(ler(SEM_EMPRESA, caminho));
      await assertFails(ler(null, caminho));
      await assertFails(ler(INATIVO, caminho));
    });

    it(`${chave}: ninguém de fora grava (nem um documento válido)`, async () => {
      const caminho = caminhoDaDeclaracao(d);
      const dados = documentoValido(chave);
      await assertFails(setDoc(doc(banco(TITULAR_B), caminho), dados));
      await assertFails(setDoc(doc(banco(SEM_EMPRESA), caminho), dados));
      await assertFails(setDoc(doc(banco(null), caminho), dados));
    });

    it(`${chave}: ninguém apaga, nem o titular nem o admin (F15-T05.i, AF-80)`, async () => {
      const caminho = caminhoDaDeclaracao(d);
      for (const alvo of [caminho, `${caminho}/Versoes/1`]) {
        await assertFails(deleteDoc(doc(banco(TITULAR), alvo)));
        await assertFails(deleteDoc(doc(banco(ADMIN), alvo)));
      }
    });
  }

  for (const d of daLoja) {
    it(`${chaveDaColecao(d)}: o vendedor de outra loja da mesma empresa não lê nem grava`, async () => {
      await assertFails(ler(VENDEDOR_L2, caminhoDaDeclaracao(d)));
      await assertFails(setDoc(doc(banco(VENDEDOR_L2), caminhoDaDeclaracao(d)), documentoValido(chaveDaColecao(d))));
    });
  }
});

describe('isolamento: fora das empresas', () => {
  it('Sistema e Planos: quem está logado lê; ninguém grava', async () => {
    for (const caminho of ['Sistema/app', 'Planos/interno']) {
      await assertSucceeds(ler(SEM_EMPRESA, caminho));
      await assertFails(ler(null, caminho));
      await assertFails(setDoc(doc(banco(ADMIN), caminho), { x: 1 }));
    }
  });

  it('Migracoes: fora do alcance de todos', async () => {
    await assertFails(ler(ADMIN, 'Migracoes/M001'));
    await assertFails(setDoc(doc(banco(ADMIN), 'Migracoes/M001'), { x: 1 }));
  });

  it('fora das empresas, ninguém apaga: nem o admin, nem a conta dona (F15-T05.i, AF-80)', async () => {
    for (const caminho of ['Sistema/app', 'Planos/interno', `Usuarios/${TITULAR}`, 'ErrosApp/e1', 'Empresas/emp-a']) {
      await assertFails(deleteDoc(doc(banco(ADMIN), caminho)));
      await assertFails(deleteDoc(doc(banco(TITULAR), caminho)));
    }
  });

  it('Usuarios: só a própria conta', async () => {
    await assertSucceeds(ler(TITULAR, `Usuarios/${TITULAR}`));
    await assertFails(ler(TITULAR, `Usuarios/${TITULAR_B}`));
    await assertFails(ler(TITULAR_B, `Usuarios/${TITULAR}`));
  });

  it('Usuarios: a conta cria só o próprio perfil, no esquema', async () => {
    const perfil = documentoValido('global/Usuarios', {
      criadoEm: serverTimestamp(),
      criadoPorUid: SEM_EMPRESA,
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: SEM_EMPRESA,
    });
    await assertFails(setDoc(doc(banco(TITULAR_B), `Usuarios/${SEM_EMPRESA}`), perfil));
    await assertFails(setDoc(doc(banco(SEM_EMPRESA), `Usuarios/${SEM_EMPRESA}`), { ...perfil, extra: 1 }));
    await assertSucceeds(setDoc(doc(banco(SEM_EMPRESA), `Usuarios/${SEM_EMPRESA}`), perfil));
  });

  it('ErrosApp: só o admin lê; a conta cria só o próprio erro', async () => {
    await assertSucceeds(ler(ADMIN, 'ErrosApp/e1'));
    await assertFails(ler(TITULAR, 'ErrosApp/e1'));
    const erro = documentoValido('global/ErrosApp', { uid: TITULAR, em: serverTimestamp() });
    await assertSucceeds(setDoc(doc(banco(TITULAR), `ErrosApp/${TITULAR}-2026-12-15-abc`), erro));
    await assertFails(setDoc(doc(banco(TITULAR), `ErrosApp/${TITULAR_B}-2026-12-15-abc`), erro));
    await assertFails(setDoc(doc(banco(TITULAR), `ErrosApp/${TITULAR}-`), erro));
    await assertFails(setDoc(doc(banco(null), `ErrosApp/${TITULAR}-2026-12-15-abc`), erro));
  });

  it('Empresas e versões: o membro lê a própria empresa e as versões; outra empresa, não', async () => {
    const leituras = [
      'Empresas/emp-a',
      'Empresas/emp-a/Produtos/p1/Versoes/1',
      'Empresas/emp-a/Promocoes/x/Versoes/1',
      'Empresas/emp-a/Lojas/loja-1/RegrasPreco/x/Versoes/1',
      'Empresas/emp-a/Lojas/loja-1/Configuracoes/formasPagamento/Versoes/1',
    ];
    for (const caminho of leituras) {
      await assertSucceeds(ler(TITULAR, caminho));
      await assertFails(ler(TITULAR_B, caminho));
    }
    await assertSucceeds(ler(SEM_EMPRESA, 'Planos/interno/Versoes/1'));
    await assertFails(ler(null, 'Planos/interno/Versoes/1'));
  });

  it('Membros pelo grupo de coleções: cada conta lê só o próprio membro', async () => {
    await assertSucceeds(ler(VENDEDOR_B, `Empresas/emp-b/Membros/${VENDEDOR_B}`));
    await assertFails(ler(VENDEDOR_B, `Empresas/emp-a/Membros/${TITULAR}`));
  });
});

const RAIZ_ARQUIVADA_V1 = [
  'Categorias',
  'Colecoes',
  'Configuracoes',
  'Depositos',
  'Eventos',
  'Produtos',
  'Promocoes',
  'RegrasPreco',
  'Vendas',
] as const;

describe('arquivo v1 na raiz (M015, F10-T01)', () => {
  beforeAll(async () => {
    const docs: Record<string, Record<string, unknown>> = {};
    for (const colecao of RAIZ_ARQUIVADA_V1) {
      docs[`${colecao}/legado-1`] = { nome: 'Legado' };
    }
    await semear(docs);
  });

  for (const colecao of RAIZ_ARQUIVADA_V1) {
    it(`${colecao}: só o admin da plataforma lê; ninguém escreve ou apaga`, async () => {
      const caminho = `${colecao}/legado-1`;
      await assertSucceeds(ler(ADMIN, caminho));
      await assertFails(ler(TITULAR, caminho));
      await assertFails(ler(TITULAR_B, caminho));
      await assertFails(ler(VENDEDOR_B, caminho));
      await assertFails(ler(SEM_EMPRESA, caminho));
      await assertFails(ler(INATIVO, caminho));
      await assertFails(ler(null, caminho));
      await assertFails(setDoc(doc(banco(ADMIN), caminho), { nome: 'Alterado' }));
      await assertFails(setDoc(doc(banco(TITULAR), caminho), { nome: 'Alterado' }));
      await assertFails(deleteDoc(doc(banco(ADMIN), caminho)));
    });
  }
});
