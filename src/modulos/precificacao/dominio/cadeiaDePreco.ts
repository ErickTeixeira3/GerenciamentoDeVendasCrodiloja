// Cadeia de preço unitário (F2-T03; plano §4.4 Chain of Responsibility, §4.8 elos da cadeia; PDVVEN-10).
//
// Produto → coleção → categoria → tabela. Cada elo é uma entrada do registro `precificacao.elos`, com prioridade:
// um elo novo (preço por loja, por cliente, atacado) entra registrando-se, sem mexer nos outros.
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import type { Centavos } from '@plataforma/dominio/dinheiro';
import type { RegraDePreco } from './regra';

/** O que a cadeia precisa saber do item (estrutural: qualquer produto ou variante com estes campos serve). */
export interface ItemPrecificavel {
  readonly produtoId: string;
  /** Preço de tabela (da variante, se ela tiver um, ou do produto, D-51). */
  readonly precoTabelaCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
}

/** O que a cadeia lê de um produto do catálogo (estrutural: o `Produto` do catálogo serve). */
export interface ProdutoPrecificavel {
  readonly id: string;
  readonly precoCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
}

/** O produto do catálogo → item da cadeia (F13-T05), em centavos, sem ida e volta em reais; sem categoria, `null`. */
export const itemPrecificavelDoProduto = (produto: ProdutoPrecificavel): ItemPrecificavel => ({
  produtoId: produto.id,
  precoTabelaCentavos: produto.precoCentavos,
  categoriaId: produto.categoriaId || null,
  colecaoId: produto.colecaoId || null,
});

/** De onde veio o preço unitário (plano §5.2, `origemPreco`). */
export type OrigemPreco = 'TABELA' | 'REGRA_PRODUTO' | 'REGRA_COLECAO' | 'REGRA_CATEGORIA' | 'MANUAL';

export interface PrecoResolvido {
  readonly precoUnitarioCentavos: Centavos;
  readonly precoTabelaCentavos: Centavos;
  readonly origemPreco: OrigemPreco;
  /** Regra que deu o preço; `null` quando o preço é o de tabela. */
  readonly regraId: string | null;
  readonly regraNome: string | null;
}

export interface EloDePreco {
  /** Menor prioridade é consultada antes. */
  readonly prioridade: number;
  /** Preço do elo, ou `null` para passar ao próximo. */
  resolver(item: ItemPrecificavel, regra: RegraDePreco): { preco: Centavos; origem: OrigemPreco } | null;
}

const precoDoMapa =
  (
    mapa: (r: RegraDePreco) => Readonly<Record<string, Centavos>>,
    chave: (i: ItemPrecificavel) => string | null,
    origem: OrigemPreco,
  ) =>
  (item: ItemPrecificavel, regra: RegraDePreco) => {
    const id = chave(item);
    if (!id) return null;
    const preco = mapa(regra)[id];
    return preco === undefined ? null : { preco, origem };
  };

/** Os elos de hoje: produto (10), coleção (20) e categoria (30). A tabela é o fim da cadeia. */
export function criarElosDePrecoV1(): Registro<EloDePreco> {
  return criarRegistro<EloDePreco>('precificacao.elos')
    .registrar('produto', {
      prioridade: 10,
      resolver: precoDoMapa(
        (r) => r.precosPorProduto,
        (i) => i.produtoId,
        'REGRA_PRODUTO',
      ),
    })
    .registrar('colecao', {
      prioridade: 20,
      resolver: precoDoMapa(
        (r) => r.precosPorColecao,
        (i) => i.colecaoId,
        'REGRA_COLECAO',
      ),
    })
    .registrar('categoria', {
      prioridade: 30,
      resolver: precoDoMapa(
        (r) => r.precosPorCategoria,
        (i) => i.categoriaId,
        'REGRA_CATEGORIA',
      ),
    });
}

/**
 * A cadeia de preço, montada na raiz de composição (F14-T02.b, plano §4.8) com os elos que as extensões registraram. O
 * nome serve às telas, que não importam os registros da plataforma.
 */
export type ElosDePreco = Registro<EloDePreco>;

/** Preço unitário do item pela regra da origem (PDVVEN-10). Sem regra, ou com regra inativa, vale a tabela. */
export function resolverPrecoUnitario(
  item: ItemPrecificavel,
  regra: RegraDePreco | null,
  elos: ElosDePreco,
): PrecoResolvido {
  const tabela: PrecoResolvido = {
    precoUnitarioCentavos: item.precoTabelaCentavos,
    precoTabelaCentavos: item.precoTabelaCentavos,
    origemPreco: 'TABELA',
    regraId: null,
    regraNome: null,
  };
  if (!regra?.ativo) return tabela;
  const ordenados = elos
    .entradas()
    .map(([, elo]) => elo)
    .sort((a, b) => a.prioridade - b.prioridade);
  for (const elo of ordenados) {
    const achado = elo.resolver(item, regra);
    if (achado) {
      return {
        ...tabela,
        precoUnitarioCentavos: achado.preco,
        origemPreco: achado.origem,
        regraId: regra.id || null,
        regraNome: regra.origemNome,
      };
    }
  }
  return tabela;
}
