// A conferência da auditoria e do estoque nas regras v2 (F12-T02; AF-15, D-74, D-75): a auditoria só nasce com a
// entidade gravada no mesmo lote, na versão dela; só a venda e os movimentos de estoque levam `estoqueDelta`, e o
// movimento tem de estar no lote (o saldo não muda sem o registro em `MovimentosEstoque`); a entidade versionada só é
// gravada com a `Versoes/{versao}`. A entidade sem conferência registrada (o acesso da plataforma) é só do admin.
import { doc, increment, serverTimestamp, Timestamp, writeBatch, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

import { documentoValido } from './documentos';
import { op, proprios, sementeDasOperacoes } from './operacoes';
import {
  A,
  ADMIN,
  auditoria,
  banco,
  conferir,
  DEP1,
  DEP2,
  encerrarAmbiente,
  GERENTE_EMPRESA,
  gravarEntidade,
  iniciarAmbiente,
  L1,
  produto,
  semear,
  semente,
  TITULAR,
  VENDEDOR,
  VENDEDOR_B,
} from './suporte';

beforeAll(() => iniciarAmbiente('conferencia'));
afterAll(() => encerrarAmbiente());
beforeEach(() => semear(sementeDasOperacoes()));

const movimento = (uid: string, sobrescrever: Record<string, unknown> = {}) =>
  documentoValido('empresa/MovimentosEstoque', {
    uid,
    em: serverTimestamp(),
    produtoId: 'prod-1',
    varianteId: 'var-1',
    depositoId: DEP1,
    loteId: null,
    lojaId: L1,
    delta: 5,
    tipo: 'AJUSTE',
    motivo: 'contagem',
    refId: null,
    registradoEm: Timestamp.fromDate(new Date(Date.now() - 60_000)),
    ...sobrescrever,
  });

/** O saldo e a auditoria de uma operação de estoque, com o que mais o teste quiser no lote. */
function moverEstoque(
  uid: string,
  o: {
    entidade: string;
    id: string;
    extras?: (lote: ReturnType<typeof writeBatch>, db: Firestore) => void;
    empresa?: string;
  },
) {
  const e = o.empresa ?? A;
  const db = banco(uid);
  const lote = writeBatch(db);
  const auditoriaId = `${o.entidade}-${o.id}-1`;
  lote.update(doc(db, `Empresas/${e}/Estoques/${DEP1}`), {
    'porVariante.var-1': increment(5),
    atualizadoEm: serverTimestamp(),
    ultimaOperacao: auditoriaId,
  });
  lote.set(
    doc(db, `Empresas/${e}/Auditoria/${auditoriaId}`),
    auditoria({
      uid,
      entidade: o.entidade,
      id: o.id,
      versao: 1,
      lojaId: L1,
      acao: 'ajustar',
      evento: 'EstoqueAjustado',
      estoqueDelta: [{ varianteId: 'var-1', depositoId: DEP1, loteId: null, delta: 5 }],
    }),
  );
  o.extras?.(lote, db);
  return lote.commit();
}

describe('estoque: o saldo só muda com o registro (AF-15)', () => {
  it('o ajuste com o movimento passa; sem o movimento, é negado', async () => {
    await conferir('com o movimento', true, op.ajustarEstoque(VENDEDOR));
    await conferir('sem o movimento', false, moverEstoque(VENDEDOR, { entidade: 'Movimento', id: 'mov-x' }));
    await conferir('o admin, sem o movimento', false, moverEstoque(ADMIN, { entidade: 'Movimento', id: 'mov-y' }));
  });

  it('o movimento precisa corresponder à primeira entrada do estoqueDelta, na loja da auditoria', async () => {
    const com = (sobrescrever: Record<string, unknown>, id: string) =>
      moverEstoque(VENDEDOR, {
        entidade: 'Movimento',
        id,
        extras: (lote, db) =>
          lote.set(doc(db, `Empresas/${A}/MovimentosEstoque/${id}`), movimento(VENDEDOR, sobrescrever)),
      });
    await conferir('igual', true, com({}, 'mov-1'));
    await conferir('outro delta', false, com({ delta: 4 }, 'mov-2'));
    await conferir('outra variante', false, com({ varianteId: 'var-2' }, 'mov-3'));
    await conferir('com refId', false, com({ refId: 'mov-4' }, 'mov-4'));
  });

  it('a reposição precisa do primeiro movimento com o id da operação', async () => {
    await conferir('reposição como o app grava', true, op.reporEstoque(VENDEDOR, 3));
    await conferir(
      'sem o primeiro movimento',
      false,
      moverEstoque(VENDEDOR, {
        entidade: 'Reposicao',
        id: 'rep-2',
        extras: (lote, db) =>
          lote.set(
            doc(db, `Empresas/${A}/MovimentosEstoque/rep-2-1`),
            movimento(VENDEDOR, { tipo: 'REPOSICAO', refId: 'rep-2' }),
          ),
      }),
    );
  });

  it('o movimento só vale com o saldo do depósito dele mudado pela mesma operação (F15-T05.e, AF-71)', async () => {
    const reposicaoCom = (depositoId: string, id: string) =>
      moverEstoque(VENDEDOR, {
        entidade: 'Reposicao',
        id,
        extras: (lote, db) => {
          const em = (n: string) => doc(db, `Empresas/${A}/MovimentosEstoque/${n}`);
          lote.set(em(id), movimento(VENDEDOR, { tipo: 'REPOSICAO', refId: id }));
          lote.set(
            em(`${id}-1`),
            movimento(VENDEDOR, { tipo: 'REPOSICAO', refId: id, depositoId, varianteId: 'var-2' }),
          );
        },
      });
    await conferir('o 2º movimento no mesmo depósito', true, reposicaoCom(DEP1, 'rep-3'));
    await conferir('o 2º movimento no depósito de outra loja', false, reposicaoCom(DEP2, 'rep-4'));
    await conferir('num depósito que não existe', false, reposicaoCom('dep-x', 'rep-5'));
  });

  it('a auditoria de uma entidade que não move estoque não leva estoqueDelta', async () => {
    const categoria = semente()[`Empresas/${A}/Categorias/cat-1`] as Record<string, unknown>;
    await conferir(
      'categoria com estoqueDelta',
      false,
      gravarEntidade({
        uid: GERENTE_EMPRESA,
        caminho: `Empresas/${A}/Categorias/cat-1`,
        entidade: 'Categoria',
        id: 'cat-1',
        lojaId: null,
        dados: { nome: 'Outra' },
        anterior: categoria,
        estoqueDelta: [{ varianteId: 'var-1', depositoId: DEP1, loteId: null, delta: 5 }],
      }),
    );
  });

  it('um membro de outra empresa não move o estoque da empresa', async () => {
    await conferir('vendedor da B', false, op.ajustarEstoque(VENDEDOR_B));
  });
});

describe('auditoria: só com a entidade gravada no lote (AF-15)', () => {
  const sozinha = (uid: string, entidade: string, id: string, versao = 1, lojaId: string | null = null) => {
    const db = banco(uid);
    const lote = writeBatch(db);
    lote.set(
      doc(db, `Empresas/${A}/Auditoria/${entidade}-${id}-${versao}`),
      auditoria({ uid, entidade, id, versao, lojaId }),
    );
    return lote.commit();
  };

  it('a auditoria sem a entidade é negada, a qualquer papel', async () => {
    await conferir('titular, produto novo', false, sozinha(TITULAR, 'Produto', 'prod-fantasma'));
    await conferir('titular, produto existente', false, sozinha(TITULAR, 'Produto', 'prod-1', 2));
    await conferir('vendedor, origem', false, sozinha(VENDEDOR, 'Origem', 'orig-1', 2, L1));
    await conferir('admin, produto novo', false, sozinha(ADMIN, 'Produto', 'prod-fantasma'));
  });

  it('a auditoria numa versão diferente da gravada é negada', async () => {
    const db = banco(GERENTE_EMPRESA);
    const lote = writeBatch(db);
    lote.update(doc(db, `Empresas/${A}/Categorias/cat-1`), {
      nome: 'Outra',
      atualizadoEm: serverTimestamp(),
      atualizadoPorUid: GERENTE_EMPRESA,
      versao: 2,
    });
    lote.set(
      doc(db, `Empresas/${A}/Auditoria/Categoria-cat-1-2`),
      auditoria({ uid: GERENTE_EMPRESA, entidade: 'Categoria', id: 'cat-1', versao: 2, lojaId: null }),
    );
    lote.set(
      doc(db, `Empresas/${A}/Auditoria/Categoria-cat-1-3`),
      auditoria({ uid: GERENTE_EMPRESA, entidade: 'Categoria', id: 'cat-1', versao: 3, lojaId: null }),
    );
    await conferir('versão 3 com a categoria na 2', false, lote.commit());
  });

  it('a entidade sem conferência registrada é auditada só pelo admin', async () => {
    await conferir('titular', false, sozinha(TITULAR, 'AcessoDaPlataforma', 'acesso-1'));
    await conferir('admin', true, sozinha(ADMIN, 'AcessoDaPlataforma', 'acesso-2'));
  });
});

describe('versões: a entidade versionada só é gravada com a Versoes/{versao} (D-75, AF-15)', () => {
  const editarProduto = (versionada: boolean) =>
    gravarEntidade({
      uid: GERENTE_EMPRESA,
      caminho: `Empresas/${A}/Produtos/prod-1`,
      entidade: 'Produto',
      id: 'prod-1',
      lojaId: null,
      dados: { nome: 'Outro nome' },
      anterior: semente()[`Empresas/${A}/Produtos/prod-1`] as Record<string, unknown>,
      versionada,
    });

  it('produto: com a versão passa; sem ela, é negado', async () => {
    await conferir('sem a versão', false, editarProduto(false));
    await conferir('com a versão', true, editarProduto(true));
  });

  it('criar produto, promoção, regra de preço e formas de pagamento sem a versão é negado', async () => {
    const sem = { versionada: false };
    await conferir(
      'produto',
      false,
      gravarEntidade({
        uid: GERENTE_EMPRESA,
        caminho: `Empresas/${A}/Produtos/prod-2`,
        entidade: 'Produto',
        id: 'prod-2',
        lojaId: null,
        dados: proprios(produto('prod-2')),
        uso: { campo: 'produtos', delta: 1 },
        ...sem,
      }),
    );
    await conferir(
      'promoção',
      false,
      gravarEntidade({
        uid: GERENTE_EMPRESA,
        caminho: `Empresas/${A}/Promocoes/promo-1`,
        entidade: 'Promocao',
        id: 'promo-1',
        lojaId: null,
        dados: proprios(documentoValido('empresa/Promocoes', { nome: 'Promoção' })),
        ...sem,
      }),
    );
    await conferir(
      'regra de preço',
      false,
      gravarEntidade({
        uid: TITULAR,
        caminho: `Empresas/${A}/Lojas/${L1}/RegrasPreco/orig-1`,
        entidade: 'RegraPreco',
        id: 'orig-1',
        lojaId: L1,
        dados: proprios(documentoValido('loja/RegrasPreco')),
        ...sem,
      }),
    );
    await conferir(
      'formas de pagamento',
      false,
      gravarEntidade({
        uid: TITULAR,
        caminho: `Empresas/${A}/Lojas/${L1}/Configuracoes/formasPagamento`,
        entidade: 'FormasPagamento',
        id: L1,
        lojaId: L1,
        dados: proprios(documentoValido('loja/Configuracoes/formasPagamento')),
        ...sem,
      }),
    );
    await conferir('promoção com a versão', true, op.criarPromocao(GERENTE_EMPRESA));
    await conferir('regra com a versão', true, op.criarRegraPreco(TITULAR));
    await conferir('formas com a versão', true, op.configurarPagamentos(TITULAR));
  });
});
