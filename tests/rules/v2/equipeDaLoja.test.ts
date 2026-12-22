// A equipe vista pelo gerente de uma loja (F12-T07; AF-24, D-94): ele lê só os membros e os convites das lojas em que é
// gerente, e a lista dele consulta pela loja (`lojas.<id> in papéis`), que a regra prova. O titular e o gerente da
// empresa continuam lendo todos. O gerente de outra loja da mesma empresa e o membro de outra empresa são negados.
import { collection, doc, getDoc, getDocs, query, Timestamp, where } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { documentoValido } from './documentos';
import {
  A,
  banco,
  conferir,
  encerrarAmbiente,
  GERENTE_EMPRESA,
  GERENTE_LOJA,
  iniciarAmbiente,
  L1,
  L2,
  membro,
  semear,
  semente,
  TITULAR,
  TITULAR_B,
  VENDEDOR,
  VENDEDOR_L2,
} from './suporte';

const GERENTE_L2 = 'gerente-loja-2';
const PAPEIS = ['gerente', 'vendedor'];
const AGORA = new Date();

const convite = (email: string, lojaId: string) =>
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
    email,
    papelEmpresa: null,
    lojas: { [lojaId]: 'vendedor' },
    situacao: 'pendente',
    expiraEm: Timestamp.fromDate(new Date(Date.now() + 7 * 86_400_000)),
  });

beforeAll(() => iniciarAmbiente('equipe-da-loja'));
afterAll(() => encerrarAmbiente());
beforeEach(() =>
  semear({
    ...semente(),
    [`Empresas/${A}/Membros/${GERENTE_L2}`]: membro(GERENTE_L2, null, { [L2]: 'gerente' }),
    [`Empresas/${A}/Convites/conv-l1`]: convite('novo.l1@teste.local', L1),
    [`Empresas/${A}/Convites/conv-l2`]: convite('novo.l2@teste.local', L2),
  }),
);

const membroDe = (uid: string, alvo: string) => getDoc(doc(banco(uid), `Empresas/${A}/Membros/${alvo}`));
const conviteDe = (uid: string, id: string) => getDoc(doc(banco(uid), `Empresas/${A}/Convites/${id}`));
const listar = (uid: string, colecao: 'Membros' | 'Convites', lojaId?: string) => {
  const ref = collection(banco(uid), `Empresas/${A}/${colecao}`);
  return getDocs(lojaId ? query(ref, where(`lojas.${lojaId}`, 'in', PAPEIS)) : ref);
};

describe('membros: o gerente da loja lê só a equipe das suas lojas (D-94)', () => {
  it('lê o vendedor da própria loja e o próprio membro; não lê os das outras lojas nem os da empresa', async () => {
    await conferir('gerente da loja 1: vendedor da loja 1', true, membroDe(GERENTE_LOJA, VENDEDOR));
    await conferir('gerente da loja 1: o próprio membro', true, membroDe(GERENTE_LOJA, GERENTE_LOJA));
    await conferir('gerente da loja 1: vendedor da loja 2', false, membroDe(GERENTE_LOJA, VENDEDOR_L2));
    await conferir('gerente da loja 1: gerente da loja 2', false, membroDe(GERENTE_LOJA, GERENTE_L2));
    await conferir('gerente da loja 1: titular', false, membroDe(GERENTE_LOJA, TITULAR));
    await conferir('gerente da loja 1: gerente da empresa', false, membroDe(GERENTE_LOJA, GERENTE_EMPRESA));
  });

  it('o gerente de outra loja da mesma empresa não lê o vendedor da loja 1', async () => {
    await conferir('gerente da loja 2: vendedor da loja 1', false, membroDe(GERENTE_L2, VENDEDOR));
    await conferir('gerente da loja 2: vendedor da loja 2', true, membroDe(GERENTE_L2, VENDEDOR_L2));
  });

  it('lista pela própria loja; sem o filtro ou pela loja de outro, é negado', async () => {
    await conferir('gerente da loja 1: lista da loja 1', true, listar(GERENTE_LOJA, 'Membros', L1));
    await conferir('gerente da loja 1: lista inteira', false, listar(GERENTE_LOJA, 'Membros'));
    await conferir('gerente da loja 1: lista da loja 2', false, listar(GERENTE_LOJA, 'Membros', L2));
    await conferir('gerente da loja 2: lista da loja 1', false, listar(GERENTE_L2, 'Membros', L1));
  });

  it('o titular e o gerente da empresa continuam listando todos; outra empresa e o vendedor, não', async () => {
    await conferir('titular: lista inteira', true, listar(TITULAR, 'Membros'));
    await conferir('gerente da empresa: lista inteira', true, listar(GERENTE_EMPRESA, 'Membros'));
    await conferir('gerente da empresa: lista da loja 2', true, listar(GERENTE_EMPRESA, 'Membros', L2));
    await conferir('titular de outra empresa: lista inteira', false, listar(TITULAR_B, 'Membros'));
    await conferir('titular de outra empresa: lista da loja 1', false, listar(TITULAR_B, 'Membros', L1));
    await conferir('vendedor da loja 1: lista da loja 1', false, listar(VENDEDOR, 'Membros', L1));
  });

  it('um membro que não existe: só quem lê a equipe toda sabe que ele não existe', async () => {
    await conferir('titular: membro novo', true, membroDe(TITULAR, 'u-novo'));
    await conferir('gerente da empresa: membro novo', true, membroDe(GERENTE_EMPRESA, 'u-novo'));
    await conferir('gerente da loja 1: membro novo', false, membroDe(GERENTE_LOJA, 'u-novo'));
  });
});

describe('convites: o gerente da loja lê só os das suas lojas (D-94)', () => {
  it('lê e lista o convite da própria loja; o de outra loja e a lista inteira, não', async () => {
    await conferir('gerente da loja 1: convite da loja 1', true, conviteDe(GERENTE_LOJA, 'conv-l1'));
    await conferir('gerente da loja 1: convite da loja 2', false, conviteDe(GERENTE_LOJA, 'conv-l2'));
    await conferir('gerente da loja 2: convite da loja 1', false, conviteDe(GERENTE_L2, 'conv-l1'));
    await conferir('gerente da loja 1: lista da loja 1', true, listar(GERENTE_LOJA, 'Convites', L1));
    await conferir('gerente da loja 1: lista inteira', false, listar(GERENTE_LOJA, 'Convites'));
    await conferir('gerente da loja 2: lista da loja 1', false, listar(GERENTE_L2, 'Convites', L1));
  });

  it('o titular e o gerente da empresa listam todos; o titular de outra empresa, não', async () => {
    await conferir('titular: lista inteira', true, listar(TITULAR, 'Convites'));
    await conferir('gerente da empresa: lista inteira', true, listar(GERENTE_EMPRESA, 'Convites'));
    await conferir('titular de outra empresa: lista inteira', false, listar(TITULAR_B, 'Convites'));
  });
});
