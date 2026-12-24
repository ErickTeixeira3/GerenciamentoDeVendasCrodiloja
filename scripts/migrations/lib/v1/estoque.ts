// Consulta de estoque v1 (F2-T07; EST-*, PROD-*; bug A2, documentado e mantido até a M008; F13-T07: saiu do
// `src/modulos/estoque/dominio/estoqueV1.ts`, D-97, C). Só a M008 (o "efetivo" de cada depósito) e o teste diferencial
// do estoque a usam; o app lê o saldo v2 (`saldos.ts`).
//
// Na v1, o produto guarda `estoque` (total legado) e `estoquePorDeposito` (só os depósitos que já receberam escrita).
// O depósito padrão sem entrada própria mostra o legado menos os outros depósitos ("estoque implícito"); mas a soma
// de "todos os depósitos" ignora esse implícito quando já existe alguma entrada (A2).

export interface EstoqueDoProdutoV1 {
  /** Total legado (`estoque`). */
  readonly legado: number;
  /** Só os depósitos com entrada própria; a presença da chave importa (escrita por incremento ou por base). */
  readonly porDeposito: Readonly<Record<string, number>>;
}

/** O "todos" do filtro de depósito do app v1 (um id, ou `'all'`/vazio para todos); desde a F13-T03, o app usa `null`. */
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
