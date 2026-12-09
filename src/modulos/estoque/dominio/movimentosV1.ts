// Planejamento das escritas de estoque v1 (F2-T07; bugs A1 e M3, documentados e mantidos até a F6).
//
// Toda operação de hoje soma a diferença ao total legado e, quando há depósito, escreve nele de um de dois jeitos:
// - o depósito já tem entrada própria: incremento;
// - não tem: grava um valor absoluto, a partir de uma **base** que muda conforme a tela (A1, M3):
//   - venda, edição e cancelamento: a base é o total legado do produto (firestoreService: createSale, updateSale e
//     deleteSale);
//   - ajuste rápido e reposição da aba Produtos: a base é o estoque que a tela mostra (com o implícito do padrão).
// Este arquivo só decide as escritas; quem grava é a infra (F3).
import { consultarEstoqueV1, temEntradaNoDeposito, TODOS_OS_DEPOSITOS, type EstoqueDoProdutoV1 } from './estoqueV1';

export type EscritaV1 =
  { readonly tipo: 'somar'; readonly valor: number } | { readonly tipo: 'definir'; readonly valor: number };

export interface MovimentoV1 {
  readonly produtoId: string;
  /** Escrita no total legado (`estoque`), ou nenhuma. */
  readonly total: EscritaV1 | null;
  /** Escrita no depósito (`estoquePorDeposito.<id>`), ou nenhuma. */
  readonly deposito: { readonly depositoId: string; readonly escrita: EscritaV1 } | null;
}

/** Linha da venda como o estoque a vê. */
export interface LinhaDeEstoqueV1 {
  readonly produtoId: string;
  readonly nome?: string;
  readonly quantidade: unknown;
}

type Estoques = ReadonlyMap<string, EstoqueDoProdutoV1>;

const somar = (valor: number): EscritaV1 => ({ tipo: 'somar', valor });
const temDeposito = (depositoId: string | null): depositoId is string =>
  Boolean(depositoId) && depositoId !== TODOS_OS_DEPOSITOS;

/** A escrita das vendas: incremento se o depósito tem entrada; senão, total legado + diferença (A1). */
function movimentoDaVenda(
  produtoId: string,
  delta: number,
  depositoId: string | null,
  estoque: EstoqueDoProdutoV1 | undefined,
): MovimentoV1 {
  if (!depositoId) return { produtoId, total: somar(delta), deposito: null };
  const escrita: EscritaV1 =
    !estoque || temEntradaNoDeposito(estoque, depositoId)
      ? somar(delta)
      : { tipo: 'definir', valor: estoque.legado + delta };
  return { produtoId, total: somar(delta), deposito: { depositoId, escrita } };
}

/** Venda registrada: baixa item a item (sem juntar linhas do mesmo produto); quantidade ausente ou 0 conta 1. */
export function planejarBaixaDaVendaV1(
  linhas: readonly LinhaDeEstoqueV1[],
  depositoId: string | null,
  estoques: Estoques,
): MovimentoV1[] {
  return linhas
    .filter((l) => l.produtoId)
    .map((l) => movimentoDaVenda(l.produtoId, -Number(l.quantidade || 1), depositoId, estoques.get(l.produtoId)));
}

export interface DiferencaDeEstoqueV1 {
  readonly produtoId: string;
  readonly nome: string;
  readonly quantidadeOriginal: number;
  readonly quantidadeNova: number;
  /** Positivo devolve ao estoque; negativo baixa. */
  readonly delta: number;
}

/**
 * Diferença por produto entre a venda gravada e a editada (EditSaleModal:91-134 e updateSale): a prévia da tela e a
 * escrita usam a mesma conta. Ordem: produtos da venda original, depois os novos.
 */
export function diferencaDaEdicaoV1(
  originais: readonly LinhaDeEstoqueV1[],
  novas: readonly LinhaDeEstoqueV1[],
): DiferencaDeEstoqueV1[] {
  const agrupar = (linhas: readonly LinhaDeEstoqueV1[]) => {
    const mapa = new Map<string, { nome: string | undefined; qtd: number }>();
    for (const l of linhas) {
      if (!l.produtoId) continue;
      mapa.set(l.produtoId, { nome: l.nome, qtd: (mapa.get(l.produtoId)?.qtd ?? 0) + Number(l.quantidade || 0) });
    }
    return mapa;
  };
  const antes = agrupar(originais);
  const depois = agrupar(novas);
  const ids = new Set([...antes.keys(), ...depois.keys()]);
  return [...ids].flatMap((produtoId) => {
    const quantidadeOriginal = antes.get(produtoId)?.qtd ?? 0;
    const quantidadeNova = depois.get(produtoId)?.qtd ?? 0;
    const delta = quantidadeOriginal - quantidadeNova;
    if (delta === 0) return [];
    const nome = depois.get(produtoId)?.nome || antes.get(produtoId)?.nome || 'Produto';
    return [{ produtoId, nome, quantidadeOriginal, quantidadeNova, delta }];
  });
}

/** Venda editada: aplica a diferença no depósito da venda; produto que não existe mais fica de fora. */
export function planejarEdicaoV1(
  diferencas: readonly DiferencaDeEstoqueV1[],
  depositoId: string | null,
  estoques: Estoques,
): MovimentoV1[] {
  return diferencas.flatMap((d) => {
    const estoque = estoques.get(d.produtoId);
    return estoque ? [movimentoDaVenda(d.produtoId, d.delta, depositoId, estoque)] : [];
  });
}

/** Venda cancelada: devolve item a item; só linhas com produto e quantidade positiva, e produtos que existem. */
export function planejarEstornoV1(
  linhas: readonly LinhaDeEstoqueV1[],
  depositoId: string | null,
  estoques: Estoques,
): MovimentoV1[] {
  return linhas.flatMap((l) => {
    const estoque = l.produtoId ? estoques.get(l.produtoId) : undefined;
    const qtd = Number(l.quantidade || 0);
    return estoque && qtd > 0 ? [movimentoDaVenda(l.produtoId, qtd, depositoId, estoque)] : [];
  });
}

/** Contexto da aba Produtos: o depósito selecionado e o padrão, para a base que a tela mostra. */
export interface ContextoDaTelaV1 {
  readonly depositoId: string | null;
  readonly padraoId: string | null;
}

/**
 * Estoque definido à mão (EST-*): no depósito, grava o número e soma a diferença para o que a tela mostrava ao total;
 * sem depósito, grava o total.
 */
export function planejarDefinicaoV1(
  produtoId: string,
  novo: number,
  estoque: EstoqueDoProdutoV1 | null,
  { depositoId, padraoId }: ContextoDaTelaV1,
): MovimentoV1 {
  if (!temDeposito(depositoId)) return { produtoId, total: { tipo: 'definir', valor: novo }, deposito: null };
  const atual = consultarEstoqueV1(estoque, depositoId, padraoId);
  return {
    produtoId,
    total: somar(novo - atual),
    deposito: { depositoId, escrita: { tipo: 'definir', valor: novo } },
  };
}

/** Ajuste rápido (+/−) e reposição em lote: a base do depósito sem entrada é o que a tela mostra (M3). */
export function planejarAjusteV1(
  produtoId: string,
  delta: number,
  estoque: EstoqueDoProdutoV1 | null,
  { depositoId, padraoId }: ContextoDaTelaV1,
): MovimentoV1 {
  if (!temDeposito(depositoId)) return { produtoId, total: somar(delta), deposito: null };
  const escrita: EscritaV1 =
    estoque && temEntradaNoDeposito(estoque, depositoId)
      ? somar(delta)
      : { tipo: 'definir', valor: consultarEstoqueV1(estoque, depositoId, padraoId) + delta };
  return { produtoId, total: somar(delta), deposito: { depositoId, escrita } };
}

/** Reposição em lote: ignora linha sem produto e quantidade inválida ou zero. */
export function planejarReposicaoV1(
  itens: readonly { readonly produtoId: string; readonly quantidade: unknown }[],
  estoques: Estoques,
  contexto: ContextoDaTelaV1,
): MovimentoV1[] {
  return itens.flatMap((i) => {
    const qtd = Number(i.quantidade);
    if (!i.produtoId || Number.isNaN(qtd) || qtd === 0) return [];
    return [planejarAjusteV1(i.produtoId, qtd, estoques.get(i.produtoId) ?? null, contexto)];
  });
}
