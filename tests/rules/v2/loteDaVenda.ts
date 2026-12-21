// O lote da venda v2 como o app vai gravar (plano §4.6; F6-T06.a, R-0121; F6-T06.b): um único `writeBatch`, sem
// leitura no aparelho, com a venda, o saldo do depósito, o resumo do dia, o uso do mês e a auditoria `Venda-{id}-1`
// (com o `estoqueDelta` e o dia da venda no fuso da loja). Também a edição e o cancelamento. Dados sintéticos.
import {
  doc,
  type Firestore,
  increment,
  serverTimestamp,
  Timestamp,
  type WriteBatch,
  writeBatch,
} from 'firebase/firestore';

import { documentoValido } from './documentos';
import { A, auditoria, DEP1, L1 } from './suporte';

/**
 * A maior venda real da semente `r4-20261214`: 7 linhas, 7 produtos, 7 unidades, 1 depósito (R-0121). Confirmada no
 * backup `2026-12-18-final-v2-0-0`: 198 vendas v2, no máximo 7 pares variante × depósito, sempre 1 depósito (R-0198).
 */
export const ITENS_DA_MAIOR_VENDA = 7;

export interface ItemSintetico {
  readonly varianteId: string;
  readonly quantidade: number;
  readonly precoCentavos: number;
}

export const carrinho = (linhas: number): ItemSintetico[] =>
  Array.from({ length: linhas }, (_, i) => ({ varianteId: `var-${i + 1}`, quantidade: 1, precoCentavos: 1000 + i }));

const dois = (n: number) => String(n).padStart(2, '0');
/** Dia no fuso da loja (America/Sao_Paulo, UTC−3, sem horário de verão desde 2019). */
export function diaDaLoja(data: Date): string {
  const d = new Date(data.getTime() - 3 * 3_600_000);
  return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`;
}

export type DocumentoDoLote = 'venda' | 'estoque' | 'resumo' | 'uso' | 'auditoria';

export interface OpcoesDoLote {
  readonly uid: string;
  readonly empresaId?: string;
  readonly lojaId?: string;
  readonly depositoId?: string;
  readonly vendaId: string;
  readonly itens: readonly ItemSintetico[];
  readonly registradaEm?: Date;
  /** Documentos a mais, de contribuidores futuros (plano §4.8). */
  readonly contribuidores?: number;
  /** Negativos: o dia da auditoria, o dia do resumo e o mês do uso (padrão: o da venda). */
  readonly diaDaAuditoria?: string;
  readonly diaDoResumo?: string;
  readonly mesDoUso?: string;
  readonly incrementoDoUso?: number;
  readonly deltaNoEstoque?: (item: ItemSintetico) => number;
  readonly sem?: readonly DocumentoDoLote[];
  /** A `schemaVersao` do resumo: 3, a do app (F11-T06); 2, a do app anterior, sem `semRegraCentavos`. */
  readonly formatoDoResumo?: 2 | 3;
  /** Negativos: escritas a mais no mesmo lote. */
  readonly extras?: (lote: WriteBatch, db: Firestore) => void;
}

export function vendaV2(o: {
  uid: string;
  vendaId: string;
  itens: readonly ItemSintetico[];
  depositoId: string;
  registradaEm: Date;
}): Record<string, unknown> {
  const total = o.itens.reduce((s, i) => s + i.quantidade * i.precoCentavos, 0);
  return documentoValido('loja/Vendas', {
    criadoEm: serverTimestamp(),
    criadoPorUid: o.uid,
    atualizadoEm: serverTimestamp(),
    atualizadoPorUid: o.uid,
    codigo: o.vendaId.slice(0, 6).toUpperCase(),
    status: 'ativa',
    registradaEm: Timestamp.fromDate(o.registradaEm),
    vendedorUid: o.uid,
    vendedorNome: o.uid,
    appVersao: '0.0.0+teste',
    versaoMotor: 'checkout@1',
    origemId: 'orig-1',
    origemNome: 'Origem',
    depositoId: o.depositoId,
    depositoNome: 'Depósito',
    pagamentos: [{ forma: 'pix', valorCentavos: total, parcelas: 1, transacao: null }],
    contextoPreco: { regra: null, promocoes: [], pagamentos: { versao: 1 } },
    itens: o.itens.map((item) => ({
      produtoId: item.varianteId,
      varianteId: item.varianteId,
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: `Produto ${item.varianteId}`,
      varianteDescricao: '',
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: item.quantidade,
      precoTabelaCentavos: item.precoCentavos,
      precoUnitarioCentavos: item.precoCentavos,
      origemPreco: 'TABELA',
      subtotalCentavos: item.quantidade * item.precoCentavos,
      descontoAlocadoCentavos: 0,
      totalCentavos: item.quantidade * item.precoCentavos,
    })),
    subtotalCentavos: total,
    totalCentavos: total,
    liquidoCentavos: total,
    itensQtd: o.itens.reduce((s, i) => s + i.quantidade, 0),
    estoqueAplicado: o.itens.map((item) => ({
      varianteId: item.varianteId,
      depositoId: o.depositoId,
      loteId: null,
      quantidade: item.quantidade,
    })),
    semCategoria: true,
    semColecao: true,
  });
}

/**
 * O incremento do resumo do dia, como o contribuidor (F6-T10.b, R-0128) grava: os campos fixos sempre, e só as
 * chaves dos mapas `por*` que mudam (nunca um mapa vazio, que por `merge` apagaria as chaves). No formato 3
 * (F11-T06), também o "sem regra" (`semRegraCentavos`), nos totais e nas fatias.
 */
export function incrementoDoResumo(
  vendas: number,
  itensQtd: number,
  total: number,
  ultimaOperacao: string,
  formato: 2 | 3 = 3,
) {
  const semRegra = formato === 3 ? { semRegraCentavos: increment(total) } : {};
  const fatia = {
    vendas: increment(vendas),
    itensQtd: increment(itensQtd),
    totalCentavos: increment(total),
    subtotalTabelaCentavos: increment(total),
    ...semRegra,
  };
  return {
    vendas: increment(vendas),
    canceladas: increment(0),
    itensQtd: increment(itensQtd),
    subtotalCentavos: increment(total),
    subtotalTabelaCentavos: increment(total),
    ...semRegra,
    descontoCentavos: increment(0),
    totalCentavos: increment(total),
    taxaCentavos: increment(0),
    comissaoCentavos: increment(0),
    porOrigem: { 'orig-1': fatia },
    porPagamento: { pix: fatia },
    semCategoria: fatia,
    semColecao: fatia,
    atualizadoEm: serverTimestamp(),
    ultimaOperacao,
    schemaVersao: formato,
  };
}

export function escreverLoteDaVenda(lote: WriteBatch, db: Firestore, o: OpcoesDoLote): void {
  const empresaId = o.empresaId ?? A;
  const lojaId = o.lojaId ?? L1;
  const depositoId = o.depositoId ?? DEP1;
  const registradaEm = o.registradaEm ?? new Date();
  const dia = diaDaLoja(registradaEm);
  const fora = new Set(o.sem ?? []);
  const operacao = `Venda-${o.vendaId}-1`;
  const empresa = `Empresas/${empresaId}`;
  const loja = `${empresa}/Lojas/${lojaId}`;
  const total = o.itens.reduce((s, i) => s + i.quantidade * i.precoCentavos, 0);
  const itensQtd = o.itens.reduce((s, i) => s + i.quantidade, 0);
  const contador = { ultimaOperacao: operacao, atualizadoEm: serverTimestamp() };

  if (!fora.has('venda')) {
    lote.set(
      doc(db, `${loja}/Vendas/${o.vendaId}`),
      vendaV2({ uid: o.uid, vendaId: o.vendaId, itens: o.itens, depositoId, registradaEm }),
    );
  }
  if (!fora.has('estoque')) {
    const porVariante = Object.fromEntries(
      o.itens.map((item) => [
        `porVariante.${item.varianteId}`,
        increment(o.deltaNoEstoque?.(item) ?? -item.quantidade),
      ]),
    );
    lote.update(doc(db, `${empresa}/Estoques/${depositoId}`), { ...porVariante, ...contador });
  }
  if (!fora.has('resumo')) {
    lote.set(
      doc(db, `${loja}/Resumos/${o.diaDoResumo ?? dia}`),
      incrementoDoResumo(1, itensQtd, total, operacao, o.formatoDoResumo),
      {
        merge: true,
      },
    );
  }
  if (!fora.has('uso')) {
    lote.set(
      doc(db, `${empresa}/Uso/${o.mesDoUso ?? dia.slice(0, 7)}`),
      { vendas: increment(o.incrementoDoUso ?? 1), schemaVersao: 2, ...contador },
      { merge: true },
    );
  }
  for (let i = 1; i <= (o.contribuidores ?? 0); i += 1) {
    lote.set(
      doc(db, `${loja}/ContribuidoresFuturos/contribuidor-${i}-${dia}`),
      { vendas: increment(1), ...contador },
      {
        merge: true,
      },
    );
  }
  if (!fora.has('auditoria')) {
    lote.set(
      doc(db, `${empresa}/Auditoria/${operacao}`),
      auditoria({
        uid: o.uid,
        entidade: 'Venda',
        id: o.vendaId,
        versao: 1,
        lojaId,
        acao: 'registrar',
        evento: 'VendaRegistrada',
        estoqueDelta: o.itens.map((item) => ({
          varianteId: item.varianteId,
          depositoId,
          loteId: null,
          delta: -item.quantidade,
        })),
        dia: o.diaDaAuditoria ?? dia,
      }),
    );
  }
  o.extras?.(lote, db);
}

export function gravarLoteDaVenda(db: Firestore, o: OpcoesDoLote): Promise<void> {
  const lote = writeBatch(db);
  escreverLoteDaVenda(lote, db, o);
  return lote.commit();
}

// ——— Edição e cancelamento (D-12, D-14): a venda na versão seguinte, a auditoria `Venda-{id}-{versao}` e o resumo ———

export interface OpcoesDaAlteracao {
  readonly uid: string;
  readonly vendaId: string;
  /** A versão gravada antes (a venda da semente ou do lote anterior). */
  readonly versaoAntes: number;
  readonly registradaEm: Date;
  readonly cancelar?: boolean;
  /** Campos da venda que mudam (na edição). */
  readonly mudancas?: Record<string, unknown>;
  readonly lojaId?: string;
  readonly diaDaAuditoria?: string;
  /** O incremento em `vendas` no resumo do dia (padrão: 0 na edição, −1 no cancelamento); `null` = sem resumo. */
  readonly vendasNoResumo?: number | null;
  readonly diaDoResumo?: string;
  /** F11-T06: o incremento em `semRegraCentavos` no resumo do dia. */
  readonly semRegraNoResumo?: number;
  /** A devolução ao estoque no cancelamento (variante → delta). */
  readonly devolucao?: Record<string, number>;
}

export function gravarAlteracaoDaVenda(db: Firestore, o: OpcoesDaAlteracao): Promise<void> {
  const lote = writeBatch(db);
  const lojaId = o.lojaId ?? L1;
  const loja = `Empresas/${A}/Lojas/${lojaId}`;
  const versao = o.versaoAntes + 1;
  const operacao = `Venda-${o.vendaId}-${versao}`;
  const dia = diaDaLoja(o.registradaEm);
  const meta = { versao, atualizadoEm: serverTimestamp(), atualizadoPorUid: o.uid };
  lote.update(
    doc(db, `${loja}/Vendas/${o.vendaId}`),
    o.cancelar
      ? {
          ...meta,
          status: 'cancelada',
          cancelamento: { em: serverTimestamp(), porUid: o.uid, motivo: 'teste' },
          estoqueAplicado: [],
        }
      : { ...meta, ...(o.mudancas ?? { origemNome: 'Origem editada' }) },
  );
  const vendasNoResumo = o.vendasNoResumo === undefined ? (o.cancelar ? -1 : 0) : o.vendasNoResumo;
  if (vendasNoResumo !== null) {
    lote.set(
      doc(db, `${loja}/Resumos/${o.diaDoResumo ?? dia}`),
      {
        vendas: increment(vendasNoResumo),
        ...(o.semRegraNoResumo === undefined ? {} : { semRegraCentavos: increment(o.semRegraNoResumo) }),
        atualizadoEm: serverTimestamp(),
        ultimaOperacao: operacao,
        schemaVersao: 2,
      },
      { merge: true },
    );
  }
  const devolucao = Object.entries(o.devolucao ?? {});
  if (devolucao.length > 0) {
    lote.update(doc(db, `Empresas/${A}/Estoques/${DEP1}`), {
      ...Object.fromEntries(devolucao.map(([v, d]) => [`porVariante.${v}`, increment(d)])),
      atualizadoEm: serverTimestamp(),
      ultimaOperacao: operacao,
    });
  }
  lote.set(
    doc(db, `Empresas/${A}/Auditoria/${operacao}`),
    auditoria({
      uid: o.uid,
      entidade: 'Venda',
      id: o.vendaId,
      versao,
      lojaId,
      acao: o.cancelar ? 'cancelar' : 'editar',
      evento: o.cancelar ? 'VendaCancelada' : 'VendaEditada',
      estoqueDelta:
        devolucao.length > 0
          ? devolucao.map(([v, d]) => ({ varianteId: v, depositoId: DEP1, loteId: null, delta: d }))
          : null,
      dia: o.diaDaAuditoria ?? dia,
    }),
  );
  return lote.commit();
}
