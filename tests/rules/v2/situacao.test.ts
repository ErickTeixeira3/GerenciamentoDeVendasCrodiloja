// Situação da empresa e da loja, recursos e limites do plano nas regras v2 (F6-T06.b; D-59, D-61, D-83, Q-30; plano
// §5.5): a empresa suspensa só lê, a encerrada só o admin acessa, a loja encerrada só lê, o teste vencido não bloqueia;
// a coleção de um recurso desligado nega escrita; um cadastro contado acima do limite é negado, e a venda nunca.
// Os contadores (`Uso`, `Estoques`, `Resumos`) não mudam sem a operação correspondente no mesmo lote.
import { doc, increment, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';

import { documentoValido, ONTEM } from './documentos';
import { diaDaLoja } from './loteDaVenda';
import { op, proprios, sementeDasOperacoes } from './operacoes';
import {
  A,
  ADMIN,
  banco,
  conferir,
  empresa,
  encerrarAmbiente,
  escreverEntidade,
  iniciarAmbiente,
  L1,
  L3,
  ler,
  produto,
  semente,
  SEM_LIMITES,
  semear,
  TITULAR,
  usoAtual,
  VENDEDOR,
  VENDEDOR_L3,
} from './suporte';

const EMPRESA = `Empresas/${A}`;

/** A empresa A com a situação, os recursos e os limites dados. */
function empresaCom(o: {
  situacao?: string;
  recursos?: Record<string, boolean>;
  limites?: Record<string, number | null>;
  testeAte?: Timestamp | null;
}) {
  return {
    [EMPRESA]: empresa({
      situacao: o.situacao ?? 'ativa',
      assinatura: {
        planoId: 'interno',
        planoVersao: 1,
        limites: { ...SEM_LIMITES, ...o.limites },
        recursos: o.recursos ?? {},
        testeAte: o.testeAte ?? null,
        desde: ONTEM,
      },
    }),
  };
}

const semearCom = (ajustes: Record<string, Record<string, unknown>>) =>
  semear({ ...sementeDasOperacoes(), ...ajustes });

beforeAll(() => iniciarAmbiente('situacao'));
afterAll(() => encerrarAmbiente());

describe('situação da empresa (D-59, D-83)', () => {
  it('suspensa: os membros leem e não gravam nada, nem a venda', async () => {
    await semearCom(empresaCom({ situacao: 'suspensa' }));
    await conferir('titular lê', true, ler(TITULAR, `${EMPRESA}/Produtos/prod-1`));
    await conferir('vendedor lê', true, ler(VENDEDOR, `${EMPRESA}/Lojas/${L1}/Origens/orig-1`));
    await conferir('titular grava', false, op.criarCategoria(TITULAR));
    await conferir('vendedor vende', false, op.vender(VENDEDOR));
    await conferir('vendedor ajusta', false, op.ajustarEstoque(VENDEDOR));
  });

  it('encerrada: só o admin acessa', async () => {
    await semearCom(empresaCom({ situacao: 'encerrada' }));
    await conferir('titular lê', false, ler(TITULAR, `${EMPRESA}/Produtos/prod-1`));
    await conferir('vendedor lê', false, ler(VENDEDOR, `${EMPRESA}/Lojas/${L1}/Vendas/x`));
    await conferir('titular grava', false, op.criarCategoria(TITULAR));
    await conferir('admin lê', true, ler(ADMIN, `${EMPRESA}/Produtos/prod-1`));
    await conferir('admin grava', true, op.criarCategoria(ADMIN));
  });

  it('em teste depois do testeAte: uso normal, sem bloqueio (D-83)', async () => {
    const vencido = Timestamp.fromDate(new Date(Date.now() - 10 * 86_400_000));
    await semearCom(empresaCom({ situacao: 'em_teste', testeAte: vencido }));
    await conferir('vendedor vende', true, op.vender(VENDEDOR));
    await conferir('titular grava', true, op.criarCategoria(TITULAR));
  });

  it('loja encerrada: só leitura, para todos os papéis da empresa e da loja', async () => {
    await semearCom({});
    await conferir('vendedor da loja lê', true, ler(VENDEDOR_L3, `${EMPRESA}/Lojas/${L3}/Vendas/x`));
    await conferir('titular lê', true, ler(TITULAR, `${EMPRESA}/Lojas/${L3}/Origens/x`));
    await conferir('vendedor da loja vende', false, op.vender(VENDEDOR_L3, L3));
    await conferir('titular vende', false, op.vender(TITULAR, L3));
    await conferir('titular cria origem', false, op.criarOrigem(TITULAR, L3));
  });
});

describe('recursos do plano (D-61): a coleção de um recurso desligado nega escrita', () => {
  for (const [recurso, criar] of [
    ['lotes', (uid: string) => op.criarLote(uid)],
    ['edicoes', (uid: string) => op.criarEdicao(uid)],
  ] as const) {
    it(`${recurso}: desligado nega, até para o titular; ligado, aceita`, async () => {
      await semearCom(empresaCom({}));
      await conferir('desligado', false, criar(TITULAR));
      await semearCom(empresaCom({ recursos: { [recurso]: true } }));
      await conferir('ligado', true, criar(TITULAR));
    });
  }
});

describe('limites do plano (D-59): o cadastro contado acima do limite é negado; a venda, nunca (Q-30)', () => {
  // A semente tem lojas 2, produtos 1, depósitos 2, membros 6 e fotos 0 em `Uso/atual`.
  for (const [campo, uso, criar] of [
    ['lojas', 2, (uid: string) => op.criarLoja(uid)],
    ['produtos', 1, (uid: string) => op.criarProduto(uid)],
    ['depositos', 2, (uid: string) => op.criarDeposito(uid)],
    ['membros', 6, (uid: string) => op.criarMembro(uid, null, { [L1]: 'vendedor' })],
    ['fotos', 0, (uid: string) => op.criarFoto(uid)],
  ] as const) {
    it(`${campo}: no limite, nega; com folga ou sem limite, aceita`, async () => {
      await semearCom(empresaCom({ limites: { [campo]: uso } }));
      await conferir('no limite', false, criar(TITULAR));
      await semearCom(empresaCom({ limites: { [campo]: uso + 1 } }));
      await conferir('com folga', true, criar(TITULAR));
    });
  }

  it('a venda passa com o limite de vendas do mês atingido', async () => {
    const mes = diaDaLoja(new Date()).slice(0, 7);
    await semearCom({
      ...empresaCom({ limites: { vendasMes: 10 } }),
      [`${EMPRESA}/Uso/${mes}`]: documentoValido('empresa/Uso', {
        vendas: 10,
        atualizadoEm: ONTEM,
        ultimaOperacao: 'Venda-antiga-1',
      }),
    });
    await conferir('vendedor vende', true, op.vender(VENDEDOR));
  });
});

describe('contadores (D-74): só mudam com a operação do mesmo lote', () => {
  it('Uso/atual: nem o titular muda sem a entidade contada', async () => {
    await semearCom({});
    const ref = doc(banco(TITULAR), `${EMPRESA}/Uso/atual`);
    await conferir('diminuir', false, updateDoc(ref, { produtos: increment(-1), atualizadoEm: serverTimestamp() }));
    await conferir('recriar', false, setDoc(ref, { ...usoAtual(), atualizadoEm: serverTimestamp() }));
  });

  it('Estoques: o saldo não muda sem a auditoria nova da operação', async () => {
    await semearCom({});
    const ref = doc(banco(VENDEDOR), `${EMPRESA}/Estoques/dep-1`);
    await conferir(
      'sem operação',
      false,
      updateDoc(ref, { 'porVariante.var-1': increment(100), atualizadoEm: serverTimestamp(), ultimaOperacao: 'X-y-1' }),
    );
  });

  it('Resumos: o resumo do dia não muda sem a venda', async () => {
    await semearCom({});
    const ref = doc(banco(VENDEDOR), `${EMPRESA}/Lojas/${L1}/Resumos/${diaDaLoja(new Date())}`);
    await conferir('sem venda', false, setDoc(ref, { vendas: increment(1) }, { merge: true }));
  });

  it('Uso/atual: Produto + FotoProduto mudam fotos e produtos juntos, e não mudam sem o Produto (R-0140)', async () => {
    const fotoAntes = documentoValido('empresa/FotosProdutos', { dataUrl: 'data:image/webp;base64,AA', bytes: 1 });
    await semearCom({ [`${EMPRESA}/FotosProdutos/prod-1`]: fotoAntes });

    const enviar = (
      modo: 'criar' | 'excluir',
      opts: { comProduto?: boolean; deltaProdutos?: number; campoExtra?: boolean } = {},
    ) => {
      const db = banco(TITULAR);
      const lote = writeBatch(db);
      const id = modo === 'criar' ? 'prod-com-foto' : 'prod-1';
      const delta = modo === 'criar' ? 1 : -1;
      if (opts.comProduto ?? true) {
        escreverEntidade(lote, db, {
          uid: TITULAR,
          caminho: `${EMPRESA}/Produtos/${id}`,
          entidade: 'Produto',
          id,
          lojaId: null,
          dados:
            modo === 'criar'
              ? proprios(produto(id))
              : { excluido: true, excluidoEm: serverTimestamp(), excluidoPorUid: TITULAR },
          ...(modo === 'excluir'
            ? { anterior: semente()[`${EMPRESA}/Produtos/${id}`] as Record<string, unknown>, acao: 'excluir' }
            : {}),
          versionada: true,
        });
      }
      escreverEntidade(lote, db, {
        uid: TITULAR,
        caminho: `${EMPRESA}/FotosProdutos/${id}`,
        entidade: 'FotoProduto',
        id,
        lojaId: null,
        dados:
          modo === 'criar'
            ? proprios(fotoAntes)
            : { excluido: true, excluidoEm: serverTimestamp(), excluidoPorUid: TITULAR },
        ...(modo === 'excluir' ? { anterior: fotoAntes, acao: 'excluir' } : {}),
      });
      lote.update(doc(db, `${EMPRESA}/Uso/atual`), {
        fotos: increment(delta),
        produtos: increment(opts.deltaProdutos ?? delta),
        ...(opts.campoExtra ? { depositos: increment(1) } : {}),
        atualizadoEm: serverTimestamp(),
        ultimaOperacao: `FotoProduto-${id}-${modo === 'criar' ? 1 : 2}`,
      });
      return lote.commit();
    };

    await conferir('criar produto com foto (+1/+1)', true, enviar('criar'));
    await conferir('excluir produto com foto (-1/-1)', true, enviar('excluir'));
    await conferir('foto mudando produtos sem gravar o produto', false, enviar('criar', { comProduto: false }));
    await conferir('delta divergente em produtos', false, enviar('criar', { deltaProdutos: -1 }));
    await conferir('campo extra junto de comProduto', false, enviar('criar', { campoExtra: true }));
  });
});
