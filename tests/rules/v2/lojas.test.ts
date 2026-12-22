// A situação das lojas nas regras v2 (F12-T01; AF-14, D-89, DoD-28): a cópia `situacaoLojas` da empresa só muda junto
// com a loja, no mesmo lote, e só para uma loja que existe; o titular cria (dentro do limite) e encerra, mas não
// reativa: só o admin da plataforma reativa uma loja encerrada. Membros de outra empresa e de outra loja são negados.
import { writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { op, proprios, sementeDasOperacoes } from './operacoes';
import { escreverSituacaoNaEmpresa } from './situacaoDasLojas';
import {
  A,
  ADMIN,
  banco,
  conferir,
  empresa,
  encerrarAmbiente,
  escreverEntidade,
  GERENTE_EMPRESA,
  GERENTE_LOJA,
  gravarEntidade,
  iniciarAmbiente,
  L1,
  L2,
  L3,
  loja,
  SEM_LIMITES,
  semear,
  semente,
  TITULAR,
  TITULAR_B,
  VENDEDOR,
} from './suporte';

beforeAll(() => iniciarAmbiente('lojas'));
afterAll(() => encerrarAmbiente());
beforeEach(() => semear(sementeDasOperacoes()));

const lojaDe = (l: string) => `Empresas/${A}/Lojas/${l}`;

/** Muda a situação da loja `l` com o que o teste quiser no lote (a cópia na empresa e o uso). */
function mudarSituacao(
  uid: string,
  l: string,
  situacao: string,
  o: { copia?: Record<string, string> | null; uso?: number } = {},
) {
  const db = banco(uid);
  const lote = writeBatch(db);
  escreverEntidade(lote, db, {
    uid,
    caminho: lojaDe(l),
    entidade: 'Loja',
    id: l,
    lojaId: null,
    dados: { situacao },
    anterior: semente()[lojaDe(l)] as Record<string, unknown>,
    ...(o.uso !== undefined ? { uso: { campo: 'lojas', delta: o.uso } } : {}),
  });
  if (o.copia !== null) escreverSituacaoNaEmpresa(lote, db, uid, o.copia ?? { [l]: situacao });
  return lote.commit();
}

/** Só a cópia na empresa, sem a loja no lote. */
const soACopia = (uid: string, mudanca: Record<string, string>) =>
  gravarEntidade({
    uid,
    caminho: `Empresas/${A}`,
    entidade: 'Empresa',
    id: A,
    lojaId: null,
    dados: {
      situacaoLojas: { ...(semente()[`Empresas/${A}`]?.['situacaoLojas'] as Record<string, string>), ...mudanca },
    },
    anterior: semente()[`Empresas/${A}`] as Record<string, unknown>,
  });

describe('o titular cria e encerra; a cópia vai junto (D-89)', () => {
  it('criar, com a cópia e o uso no lote, passa', async () => {
    await conferir('criar', true, op.criarLoja(TITULAR));
  });

  it('encerrar, com a cópia e o uso no lote, passa', async () => {
    await conferir('encerrar', true, op.encerrarLoja(TITULAR, L2));
  });

  it('encerrar sem mudar a cópia é negado', async () => {
    await conferir('sem a cópia', false, mudarSituacao(TITULAR, L2, 'encerrada', { copia: null, uso: -1 }));
  });

  it('a cópia de outra loja junto com a loja do lote é negada', async () => {
    await conferir(
      'duas chaves',
      false,
      mudarSituacao(TITULAR, L2, 'encerrada', { copia: { [L2]: 'encerrada', [L1]: 'encerrada' }, uso: -1 }),
    );
  });

  it('passar do limite de lojas é negado', async () => {
    const limitada = empresa({
      assinatura: { ...(empresa()['assinatura'] as Record<string, unknown>), limites: { ...SEM_LIMITES, lojas: 2 } },
    });
    await semear({ ...sementeDasOperacoes(), [`Empresas/${A}`]: limitada });
    await conferir('a terceira loja ativa', false, op.criarLoja(TITULAR));
  });
});

describe('só a loja muda a cópia (AF-14)', () => {
  it('ativar na empresa um id sem loja é negado', async () => {
    await conferir('id sem loja', false, soACopia(TITULAR, { 'loja-fantasma': 'ativa' }));
  });

  it('mudar na empresa a situação de uma loja que existe, sem a loja, é negado', async () => {
    await conferir('reativar pela cópia', false, soACopia(TITULAR, { [L3]: 'ativa' }));
    await conferir('encerrar pela cópia', false, soACopia(TITULAR, { [L2]: 'encerrada' }));
  });

  it('o nome da empresa continua mudando sem a loja', async () => {
    await conferir(
      'nome',
      true,
      gravarEntidade({
        uid: TITULAR,
        caminho: `Empresas/${A}`,
        entidade: 'Empresa',
        id: A,
        lojaId: null,
        dados: { nome: 'Outro nome' },
        anterior: semente()[`Empresas/${A}`] as Record<string, unknown>,
      }),
    );
  });
});

describe('só o admin reativa (D-89)', () => {
  it('o titular não reativa a loja encerrada; o admin reativa', async () => {
    await conferir('titular', false, mudarSituacao(TITULAR, L3, 'ativa', { uso: 1 }));
    await conferir('admin', true, mudarSituacao(ADMIN, L3, 'ativa', { uso: 1 }));
  });

  it('o titular não cria uma loja já encerrada', async () => {
    const db = banco(TITULAR);
    const lote = writeBatch(db);
    escreverEntidade(lote, db, {
      uid: TITULAR,
      caminho: lojaDe('loja-9'),
      entidade: 'Loja',
      id: 'loja-9',
      lojaId: null,
      dados: proprios(loja('Loja nova', 'encerrada')),
    });
    escreverSituacaoNaEmpresa(lote, db, TITULAR, { 'loja-9': 'encerrada' });
    await conferir('loja nova encerrada', false, lote.commit());
  });
});

describe('outros membros', () => {
  it('membro de outra empresa e de outra loja não mexem nas lojas', async () => {
    await conferir('titular da B', false, op.criarLoja(TITULAR_B));
    await conferir('gerente da loja 1 encerrando a 2', false, op.encerrarLoja(GERENTE_LOJA, L2));
    await conferir('vendedor da loja 1', false, op.encerrarLoja(VENDEDOR, L1));
    await conferir('gerente da empresa', false, soACopia(GERENTE_EMPRESA, { [L2]: 'encerrada' }));
  });
});
