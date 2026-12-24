// Regra de preço por origem (F2-T03; plano §5.2 RegrasPreco; PDVVEN-09; M4).
import { ajusteComValor, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';

export interface RegraDePreco {
  readonly id: string;
  /** Origem a que a regra pertence. No formato de hoje, `origemId` ou, na falta dele, `eventoId`. */
  readonly origemId: string;
  /** Nome da origem gravado na regra (vai para `regraPrecoNome` do item). */
  readonly origemNome: string | null;
  readonly ativo: boolean;
  /** Comissão padrão, sobre o total da venda; `null` quando não há. */
  readonly comissao: Ajuste | null;
  /** Desconto padrão da regra; `null` quando não há. */
  readonly descontoPadrao: Ajuste | null;
  readonly precosPorProduto: Readonly<Record<string, Centavos>>;
  readonly precosPorColecao: Readonly<Record<string, Centavos>>;
  readonly precosPorCategoria: Readonly<Record<string, Centavos>>;
}

const daOrigemAtiva = (origemId: string) => (r: RegraDePreco) => r.ativo && r.origemId === origemId;

/** Regra ativa da origem: a **primeira** da lista, como no PDV de hoje (PDVVEN-09). Sem origem → `null`. */
export function resolverRegraAtiva(regras: readonly RegraDePreco[], origemId: string | null): RegraDePreco | null {
  if (!origemId) return null;
  return regras.find(daOrigemAtiva(origemId)) ?? null;
}

/**
 * Regra ativa da origem pela **última** da lista, como a VendasList calcula hoje. É a divergência M4: com duas regras
 * ativas na mesma origem, o PDV e o histórico usam regras diferentes. Some na M009, quando o id da regra passa a ser
 * o da origem e só pode existir uma.
 */
export function resolverRegraAtivaPelaUltima(
  regras: readonly RegraDePreco[],
  origemId: string | null,
): RegraDePreco | null {
  if (!origemId) return null;
  return regras.findLast(daOrigemAtiva(origemId)) ?? null;
}

/**
 * A regra como está gravada (F13-T01): o nome dela e a exclusão lógica; a comissão e o desconto padrão ficam como
 * foram gravados, inclusive com valor zero (a tela de regras os mostra assim; a venda os ignora).
 */
export interface RegraCadastrada extends RegraDePreco {
  readonly nome: string;
  readonly excluido: boolean;
}

/**
 * O que a tela de regras grava (F13-T04): a origem (o id da regra, M4), o nome, a situação, os ajustes ligados (`null`
 * quando desligados) e os preços em centavos, sem ida e volta em reais.
 */
export type DadosDaRegra = Pick<
  RegraCadastrada,
  | 'origemId'
  | 'nome'
  | 'ativo'
  | 'comissao'
  | 'descontoPadrao'
  | 'precosPorProduto'
  | 'precosPorColecao'
  | 'precosPorCategoria'
>;

const comValor = (ajuste: Ajuste | null): Ajuste | null => (ajuste && ajusteComValor(ajuste) ? ajuste : null);

/**
 * As regras que a venda usa (F13-T05): só as não excluídas, com o nome da origem de hoje (o `regraNome` dos itens) e
 * sem a comissão ou o desconto padrão de valor zero, que a venda ignora. É o que o PDV lia do formato de tela v1
 * (`regraDeLegado` sobre o `regrasParaTelaV1`), sem a ida e volta em reais.
 */
export function regrasDaVenda(
  regras: readonly RegraCadastrada[],
  origens: readonly { readonly id: string; readonly nome: string }[],
): RegraDePreco[] {
  const nomes = new Map(origens.map((o) => [o.id, o.nome]));
  return regras
    .filter((r) => !r.excluido)
    .map((r) => ({
      id: r.id,
      origemId: r.origemId,
      origemNome: nomes.get(r.origemId) || null,
      ativo: r.ativo,
      comissao: comValor(r.comissao),
      descontoPadrao: comValor(r.descontoPadrao),
      precosPorProduto: r.precosPorProduto,
      precosPorColecao: r.precosPorColecao,
      precosPorCategoria: r.precosPorCategoria,
    }));
}
