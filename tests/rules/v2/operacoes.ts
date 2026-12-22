// As operações do app nas regras v2 (F6-T06.b), como os repositórios v2 gravam (R-0123, R-0126, R-0127): cada uma
// é um lote com a entidade, a auditoria `{Entidade}-{id}-{versao}`, as `Versoes` (nas versionadas) e o contador do
// plano. Usadas pela matriz de permissões, pela situação e pelos recursos e limites. Dados sintéticos.
import { doc, increment, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore';

import { documentoValido, ONTEM } from './documentos';
import { carrinho, diaDaLoja, gravarAlteracaoDaVenda, gravarLoteDaVenda, vendaV2 } from './loteDaVenda';
import { escreverSituacaoNaEmpresa } from './situacaoDasLojas';
import {
  A,
  auditoria,
  banco,
  DEP1,
  deposito,
  empresa,
  escreverEntidade,
  estoque,
  gravarEntidade,
  L1,
  loja,
  membro,
  produto,
  semente,
  usoAtual,
  VENDEDOR,
} from './suporte';

/** Os metadados que o `escreverEntidade` acrescenta: o resto é o que a tela manda. */
const METADADOS = new Set([
  'criadoEm',
  'criadoPorUid',
  'atualizadoEm',
  'atualizadoPorUid',
  'versao',
  'schemaVersao',
  'excluido',
  'excluidoEm',
  'excluidoPorUid',
]);
export const proprios = (d: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(d).filter(([k]) => !METADADOS.has(k)));

const lojaDe = (l: string) => `Empresas/${A}/Lojas/${l}`;

/** A venda da semente das alterações (registrada ontem, versão 1). */
export const VENDA_DA_SEMENTE = 'venda-semente';
export const REGISTRADA_ONTEM = new Date(Date.now() - 86_400_000);

/** O que as operações precisam além da semente: a venda de ontem e o resumo dela, um custo e duas auditorias. */
export function sementeDasOperacoes(): Record<string, Record<string, unknown>> {
  const venda = vendaV2({
    uid: VENDEDOR,
    vendaId: VENDA_DA_SEMENTE,
    itens: carrinho(2),
    depositoId: DEP1,
    registradaEm: REGISTRADA_ONTEM,
  });
  return {
    [`${lojaDe(L1)}/Vendas/${VENDA_DA_SEMENTE}`]: { ...venda, criadoEm: ONTEM, atualizadoEm: ONTEM },
    [`${lojaDe(L1)}/Resumos/${diaDaLoja(REGISTRADA_ONTEM)}`]: documentoValido('loja/Resumos', {
      vendas: 1,
      atualizadoEm: ONTEM,
      ultimaOperacao: `Venda-${VENDA_DA_SEMENTE}-1`,
    }),
    [`Empresas/${A}/ProdutosCustos/prod-1`]: documentoValido('empresa/ProdutosCustos'),
    [`Empresas/${A}/Auditoria/Venda-${VENDA_DA_SEMENTE}-1`]: documentoValido('empresa/Auditoria', {
      lojaId: L1,
      em: ONTEM,
    }),
    [`Empresas/${A}/Auditoria/Produto-prod-1-1`]: documentoValido('empresa/Auditoria', { lojaId: null, em: ONTEM }),
  };
}

export const op = {
  criarEmpresa(uid: string, id = 'emp-nova') {
    const db = banco(uid);
    const lote = writeBatch(db);
    escreverEntidade(lote, db, {
      uid,
      empresa: id,
      caminho: `Empresas/${id}`,
      entidade: 'Empresa',
      id,
      lojaId: null,
      dados: proprios(empresa({ situacaoLojas: {} })),
    });
    lote.set(doc(db, `Empresas/${id}/Uso/atual`), {
      ...usoAtual(),
      atualizadoEm: serverTimestamp(),
      ultimaOperacao: `Empresa-${id}-1`,
    });
    return lote.commit();
  },
  /** A loja, a situação dela na empresa e o uso, num lote, como o app grava (F12-T01, D-89). */
  criarLoja: (uid: string, id = 'loja-9') =>
    gravarEntidade({
      uid,
      caminho: `${lojaDe(id)}`,
      entidade: 'Loja',
      id,
      lojaId: null,
      dados: proprios(loja('Loja nova')),
      uso: { campo: 'lojas', delta: 1 },
      extras: (lote, db) => escreverSituacaoNaEmpresa(lote, db, uid, { [id]: 'ativa' }),
    }),
  encerrarLoja: (uid: string, id = L1) =>
    gravarEntidade({
      uid,
      caminho: lojaDe(id),
      entidade: 'Loja',
      id,
      lojaId: null,
      dados: { situacao: 'encerrada' },
      anterior: semente()[lojaDe(id)] as Record<string, unknown>,
      uso: { campo: 'lojas', delta: -1 },
      extras: (lote, db) => escreverSituacaoNaEmpresa(lote, db, uid, { [id]: 'encerrada' }),
    }),
  perfilDaLoja: (uid: string, id = L1) =>
    gravarEntidade({
      uid,
      caminho: lojaDe(id),
      entidade: 'Loja',
      id,
      lojaId: null,
      dados: { nome: 'Novo nome' },
      anterior: semente()[lojaDe(id)] as Record<string, unknown>,
    }),
  criarMembro: (
    uid: string,
    papelEmpresa: 'titular' | 'gerente' | null,
    lojas: Record<string, 'gerente' | 'vendedor'>,
    id = 'membro-novo',
  ) =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/Membros/${id}`,
      entidade: 'Membro',
      id,
      lojaId: null,
      dados: proprios(membro(id, papelEmpresa, lojas)),
      uso: { campo: 'membros', delta: 1 },
    }),
  criarProduto: (uid: string, id = 'prod-novo') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/Produtos/${id}`,
      entidade: 'Produto',
      id,
      lojaId: null,
      dados: proprios(produto(id)),
      versionada: true,
      uso: { campo: 'produtos', delta: 1 },
    }),
  criarCategoria: (uid: string, id = 'cat-nova') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/Categorias/${id}`,
      entidade: 'Categoria',
      id,
      lojaId: null,
      dados: proprios(documentoValido('empresa/Categorias', { nome: 'Categoria' })),
    }),
  criarColecao: (uid: string, id = 'col-nova') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/Colecoes/${id}`,
      entidade: 'Colecao',
      id,
      lojaId: null,
      dados: proprios(documentoValido('empresa/Colecoes', { nome: 'Coleção' })),
    }),
  criarFoto: (uid: string, id = 'prod-1') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/FotosProdutos/${id}`,
      entidade: 'FotoProduto',
      id,
      lojaId: null,
      dados: proprios(documentoValido('empresa/FotosProdutos', { dataUrl: 'data:image/webp;base64,AA', bytes: 1 })),
      uso: { campo: 'fotos', delta: 1 },
    }),
  criarCusto: (uid: string, id = 'prod-novo') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/ProdutosCustos/${id}`,
      entidade: 'ProdutoCusto',
      id,
      lojaId: null,
      dados: proprios(documentoValido('empresa/ProdutosCustos')),
    }),
  criarPromocao: (uid: string, id = 'promo-nova') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/Promocoes/${id}`,
      entidade: 'Promocao',
      id,
      lojaId: null,
      dados: proprios(documentoValido('empresa/Promocoes', { nome: 'Promoção' })),
      versionada: true,
    }),
  criarDeposito(uid: string, id = 'dep-novo') {
    const db = banco(uid);
    const lote = writeBatch(db);
    escreverEntidade(lote, db, {
      uid,
      caminho: `Empresas/${A}/Depositos/${id}`,
      entidade: 'Deposito',
      id,
      lojaId: null,
      dados: proprios(deposito([L1])),
      uso: { campo: 'depositos', delta: 1 },
    });
    lote.set(doc(db, `Empresas/${A}/Estoques/${id}`), {
      ...estoque([L1], {}),
      atualizadoEm: serverTimestamp(),
      ultimaOperacao: `Deposito-${id}-1`,
    });
    return lote.commit();
  },
  criarLote: (uid: string, id = 'lote-novo') =>
    gravarEntidade({
      uid,
      caminho: `Empresas/${A}/Lotes/${id}`,
      entidade: 'Lote',
      id,
      lojaId: null,
      dados: proprios(documentoValido('empresa/Lotes')),
    }),
  criarOrigem: (uid: string, l = L1, id = 'orig-nova') =>
    gravarEntidade({
      uid,
      caminho: `${lojaDe(l)}/Origens/${id}`,
      entidade: 'Origem',
      id,
      lojaId: l,
      dados: proprios(documentoValido('loja/Origens', { nome: 'Origem' })),
    }),
  criarEdicao: (uid: string, l = L1, id = 'ed-nova') =>
    gravarEntidade({
      uid,
      caminho: `${lojaDe(l)}/Edicoes/${id}`,
      entidade: 'Edicao',
      id,
      lojaId: l,
      dados: proprios(documentoValido('loja/Edicoes')),
    }),
  criarRegraPreco: (uid: string, l = L1, id = 'orig-1') =>
    gravarEntidade({
      uid,
      caminho: `${lojaDe(l)}/RegrasPreco/${id}`,
      entidade: 'RegraPreco',
      id,
      lojaId: l,
      dados: proprios(documentoValido('loja/RegrasPreco')),
      versionada: true,
    }),
  configurarPagamentos: (uid: string, l = L1) =>
    gravarEntidade({
      uid,
      caminho: `${lojaDe(l)}/Configuracoes/formasPagamento`,
      entidade: 'FormasPagamento',
      id: l,
      lojaId: l,
      dados: proprios(documentoValido('loja/Configuracoes/formasPagamento')),
      versionada: true,
    }),
  configurarEstoque: (uid: string, l = L1) =>
    gravarEntidade({
      uid,
      caminho: `${lojaDe(l)}/Configuracoes/estoque`,
      entidade: 'ConfiguracaoEstoque',
      id: l,
      lojaId: l,
      dados: { depositoPadraoId: DEP1 },
    }),
  vender: (uid: string, l = L1, vendaId = 'venda-nova', itens = 2) =>
    gravarLoteDaVenda(banco(uid), { uid, vendaId, lojaId: l, itens: carrinho(itens) }),
  editarVenda: (uid: string) =>
    gravarAlteracaoDaVenda(banco(uid), {
      uid,
      vendaId: VENDA_DA_SEMENTE,
      versaoAntes: 1,
      registradaEm: REGISTRADA_ONTEM,
    }),
  cancelarVenda: (uid: string) =>
    gravarAlteracaoDaVenda(banco(uid), {
      uid,
      vendaId: VENDA_DA_SEMENTE,
      versaoAntes: 1,
      registradaEm: REGISTRADA_ONTEM,
      cancelar: true,
      devolucao: { 'var-1': 1 },
    }),
  /** Ajuste de estoque fora de venda: o movimento, o saldo e a auditoria `Movimento-{id}-1`. */
  ajustarEstoque(uid: string, l = L1, dep = DEP1, id = 'mov-1', delta = 5) {
    const db = banco(uid);
    const lote = writeBatch(db);
    lote.set(
      doc(db, `Empresas/${A}/MovimentosEstoque/${id}`),
      documentoValido('empresa/MovimentosEstoque', {
        uid,
        em: serverTimestamp(),
        produtoId: 'prod-1',
        varianteId: 'var-1',
        depositoId: dep,
        loteId: null,
        lojaId: l,
        delta,
        tipo: 'AJUSTE',
        motivo: 'contagem',
        refId: null,
        registradoEm: Timestamp.fromDate(new Date(Date.now() - 60_000)),
      }),
    );
    lote.update(doc(db, `Empresas/${A}/Estoques/${dep}`), {
      'porVariante.var-1': increment(delta),
      atualizadoEm: serverTimestamp(),
      ultimaOperacao: `Movimento-${id}-1`,
    });
    lote.set(
      doc(db, `Empresas/${A}/Auditoria/Movimento-${id}-1`),
      auditoria({
        uid,
        entidade: 'Movimento',
        id,
        versao: 1,
        lojaId: l,
        acao: 'ajustar',
        evento: 'EstoqueAjustado',
        estoqueDelta: [{ varianteId: 'var-1', depositoId: dep, loteId: null, delta }],
      }),
    );
    return lote.commit();
  },
  /**
   * Reposição (R-0130): os movimentos com `refId`, o saldo e a auditoria `Reposicao-{refId}-1`. O primeiro movimento tem
   * o id da operação, como o app grava (AF-15, F12-T02); os outros, `{refId}-{n}`.
   */
  reporEstoque(uid: string, itens: number, l = L1, opId = 'rep-1') {
    const db = banco(uid);
    const lote = writeBatch(db);
    const variantes = Array.from({ length: itens }, (_, i) => `var-${i + 1}`);
    for (const [i, v] of variantes.entries()) {
      lote.set(
        doc(db, `Empresas/${A}/MovimentosEstoque/${i === 0 ? opId : `${opId}-${i}`}`),
        documentoValido('empresa/MovimentosEstoque', {
          uid,
          em: serverTimestamp(),
          produtoId: v,
          varianteId: v,
          depositoId: DEP1,
          loteId: null,
          lojaId: l,
          delta: 3,
          tipo: 'REPOSICAO',
          motivo: '',
          refId: opId,
          registradoEm: Timestamp.fromDate(new Date(Date.now() - 60_000)),
        }),
      );
    }
    lote.update(doc(db, `Empresas/${A}/Estoques/${DEP1}`), {
      ...Object.fromEntries(variantes.map((v) => [`porVariante.${v}`, increment(3)])),
      atualizadoEm: serverTimestamp(),
      ultimaOperacao: `Reposicao-${opId}-1`,
    });
    lote.set(
      doc(db, `Empresas/${A}/Auditoria/Reposicao-${opId}-1`),
      auditoria({
        uid,
        entidade: 'Reposicao',
        id: opId,
        versao: 1,
        lojaId: l,
        acao: 'repor',
        evento: 'EstoqueAjustado',
        estoqueDelta: variantes.map((v) => ({ varianteId: v, depositoId: DEP1, loteId: null, delta: 3 })),
      }),
    );
    return lote.commit();
  },
};
