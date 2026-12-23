// Consulta de estoque v1 (F2-T07; EST-*, PROD-*; bug A2, documentado e mantido até a M008).
//
// Hoje o produto guarda `estoque` (total legado) e `estoquePorDeposito` (só os depósitos que já receberam escrita).
// O depósito padrão sem entrada própria mostra o legado menos os outros depósitos ("estoque implícito"); mas a soma
// de "todos os depósitos" ignora esse implícito quando já existe alguma entrada (A2).
import { compararTexto } from '@plataforma/dominio/ordenacao';
import { arredondarMeioParaCima, centavos, somar, type Centavos } from '@plataforma/dominio/dinheiro';

export interface EstoqueDoProdutoV1 {
  /** Total legado (`estoque`). */
  readonly legado: number;
  /** Só os depósitos com entrada própria; a presença da chave importa (escrita por incremento ou por base). */
  readonly porDeposito: Readonly<Record<string, number>>;
}

export interface DepositoV1 {
  readonly id: string;
  readonly nome: string;
  readonly padrao: boolean;
}

/**
 * O "todos" do filtro de depósito do app v1 (um id, ou `'all'`/vazio para todos). Desde a F13-T03, as telas usam
 * `saldos.ts` e `null` para todos; isto fica só para o código v1 (as migrações e os testes), que sai do `src/` na
 * F13-T07 (D-97, C).
 */
export const TODOS_OS_DEPOSITOS = 'all';

type Documento = Readonly<Record<string, unknown>>;

const legadoDe = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0);

export function estoqueDoProdutoDeLegado(produto: Documento | null | undefined): EstoqueDoProdutoV1 {
  const mapa = (produto?.['estoquePorDeposito'] ?? {}) as Documento;
  const porDeposito: Record<string, number> = {};
  for (const [id, v] of Object.entries(mapa)) porDeposito[id] = Number(v) || 0;
  return { legado: legadoDe(produto?.['estoque']), porDeposito };
}

export const temEntradaNoDeposito = (estoque: EstoqueDoProdutoV1, depositoId: string): boolean =>
  Object.hasOwn(estoque.porDeposito, depositoId);

/** O depósito marcado como padrão, senão o primeiro, senão nenhum (as 3 cópias de hoje). */
export const depositoPadraoV1 = <D extends { readonly padrao?: boolean }>(depositos: readonly D[]): D | null =>
  depositos.find((d) => d.padrao) ?? depositos[0] ?? null;

/** Padrão primeiro, depois por nome (DepositosModal). */
export const ordenarDepositosV1 = <D extends { readonly padrao?: boolean; readonly nome?: string }>(
  depositos: readonly D[],
): D[] =>
  [...depositos].sort((a, b) => {
    if (Boolean(a.padrao) !== Boolean(b.padrao)) return a.padrao ? -1 : 1;
    return compararTexto(a.nome ?? '', b.nome ?? '');
  });

/** `getProductStock` de hoje, com o A2. */
export function consultarEstoqueV1(
  estoque: EstoqueDoProdutoV1 | null,
  depositoId: string | null,
  padraoId: string | null = null,
): number {
  if (!estoque) return 0;
  const entradas = Object.entries(estoque.porDeposito);
  if (!depositoId || depositoId === TODOS_OS_DEPOSITOS) {
    return entradas.length > 0 ? entradas.reduce((t, [, v]) => t + v, 0) : estoque.legado;
  }
  if (temEntradaNoDeposito(estoque, depositoId)) return estoque.porDeposito[depositoId] as number;
  if (padraoId && depositoId === padraoId) {
    // O padrão não tem entrada (senão teria saído acima): os outros são todas as entradas.
    const outros = entradas.reduce((t, [, v]) => t + v, 0);
    return Math.max(0, estoque.legado - outros);
  }
  return 0;
}

export interface ProdutoComEstoqueV1 {
  readonly ativo: boolean;
  readonly precoCentavos: Centavos;
  readonly estoque: EstoqueDoProdutoV1;
}

/**
 * Valor em estoque da aba Produtos (EST-03): produtos ativos, só o estoque positivo, a preço de venda. Um estoque
 * fracionado (gravado pelo app antigo) entra arredondado ao centavo, sem derrubar a aba (conferência da R4, R-0117).
 */
export function valorEmEstoqueV1(
  produtos: readonly ProdutoComEstoqueV1[],
  depositoId: string | null,
  padraoId: string | null,
): Centavos {
  return somar(
    ...produtos
      .filter((p) => p.ativo)
      .map((p) => {
        const qtd = consultarEstoqueV1(p.estoque, depositoId, padraoId);
        return centavos(arredondarMeioParaCima(p.precoCentavos * (qtd > 0 ? qtd : 0)));
      }),
  );
}

/** Resumo do card de depósito (DepositosModal): produtos com estoque positivo e o total de unidades, ativos ou não. */
export function resumoDoDepositoV1(
  estoques: readonly EstoqueDoProdutoV1[],
  depositoId: string,
  padraoId: string | null,
): { produtosComEstoque: number; unidades: number } {
  const positivos = estoques.map((e) => consultarEstoqueV1(e, depositoId, padraoId)).filter((q) => q > 0);
  return { produtosComEstoque: positivos.length, unidades: positivos.reduce((t, q) => t + q, 0) };
}
