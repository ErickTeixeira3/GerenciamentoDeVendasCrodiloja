// O catálogo do PDV a partir das coleções da sessão (F5-T03.a, F13-T05): os produtos e as categorias são as entidades
// do catálogo, e o card mostra o preço da cadeia em centavos, sem ida e volta em reais. Só os não excluídos, por nome,
// como as listas das telas antigas entregavam.
import {
  agruparCatalogoDoPdvV1,
  contarVendasPorCategoriaV1,
  ordenarCategoriasPorVendasV1,
  produtosAtivosV1,
  type ClassificacaoDoCatalogo,
  type Produto,
  type VendaParaRankingV1,
} from '@modulos/catalogo/publico/dominio';
import {
  itemPrecificavelDoProduto,
  resolverPrecoUnitario,
  type RegraDePreco,
} from '@modulos/precificacao/publico/dominio';
import { naoExcluidosPorNome } from '@plataforma/dominio/ordenacao';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { CategoriaDoFiltro } from './FiltroDeCategorias';
import type { ProdutoDoCard } from './CardDoProduto';

/** O produto do PDV é a entidade do catálogo. */
export type ProdutoDoPdv = Produto;

export interface GrupoDoPdv {
  readonly id: string;
  readonly nome: string;
  readonly produtos: readonly ProdutoDoPdv[];
}

/** Os produtos que o PDV mostra: os não excluídos, por nome (os inativos ficam de fora em `categoriasDoPdv`). */
export const produtosDoPdv = (produtos: readonly Produto[]): ProdutoDoPdv[] => naoExcluidosPorNome(produtos);

export const produtoDoCard = (produto: ProdutoDoPdv, regra: RegraDePreco | null): ProdutoDoCard => {
  const preco = resolverPrecoUnitario(itemPrecificavelDoProduto(produto), regra);
  return {
    id: produto.id,
    nome: produto.nome,
    foto: produto.fotoUrl || null,
    precoCentavos: preco.precoUnitarioCentavos,
    precoTabelaCentavos: preco.precoTabelaCentavos,
  };
};

export interface CategoriasDoPdv {
  readonly ativos: readonly ProdutoDoPdv[];
  /** As categorias na ordem das vendas dos últimos 6 meses, com as contagens dos chips. */
  readonly categorias: readonly CategoriaDoFiltro[];
}

/** Os produtos ativos e as categorias na ordem das vendas dos últimos 6 meses (PDVCAT-01, PDVCAT-03, PDVCAT-04, F9-T03). */
export function categoriasDoPdv(
  produtos: readonly ProdutoDoPdv[],
  categorias: readonly ClassificacaoDoCatalogo[],
  vendasOuRanking: ListaDeTelaV1 | Readonly<Record<string, number>>,
  agora: Date,
): CategoriasDoPdv {
  const ativos = produtosAtivosV1(produtos);
  const vendidas: Readonly<Record<string, number>> = Array.isArray(vendasOuRanking)
    ? contarVendasPorCategoriaV1(
        vendasOuRanking as readonly VendaParaRankingV1[],
        new Map(produtos.map((p) => [p.id, p.categoriaId ?? ''])),
        agora,
      )
    : (vendasOuRanking as Readonly<Record<string, number>>);
  const ordenadas = ordenarCategoriasPorVendasV1(
    naoExcluidosPorNome(categorias).map((c) => ({ id: c.id, nome: c.nome })),
    vendidas,
  );
  return {
    ativos,
    categorias: ordenadas.map((c) => ({
      id: c.id,
      nome: c.nome,
      produtos: ativos.filter((p) => p.categoriaId === c.id).length,
      vendidas: vendidas[c.id] || 0,
    })),
  };
}

/** Os grupos que casam com a busca e com as categorias escolhidas, com "Outros" no fim (PDVCAT-02, PDVCAT-03, PDVCAT-06, PDVCAT-07). */
export const gruposDoPdv = (
  { ativos, categorias }: CategoriasDoPdv,
  busca: string,
  escolhidas: readonly string[],
): GrupoDoPdv[] => agruparCatalogoDoPdvV1(ativos, categorias, busca, escolhidas);
