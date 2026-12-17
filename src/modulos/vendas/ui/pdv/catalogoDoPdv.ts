// O catálogo do PDV a partir das listas da sessão (F5-T03.a): as listas ainda estão no formato das telas antigas
// (D-82), e estas funções as leem nos tipos do domínio, guardando o documento original para o carrinho.
import {
  agruparCatalogoDoPdvV1,
  contarVendasPorCategoriaV1,
  ordenarCategoriasPorVendasV1,
  produtosAtivosV1,
  type VendaParaRankingV1,
} from '@modulos/catalogo/publico/dominio';
import {
  itemPrecificavelDeProdutoV1,
  resolverPrecoUnitario,
  type RegraDePreco,
} from '@modulos/precificacao/publico/dominio';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { CategoriaDoFiltro } from './FiltroDeCategorias';
import type { ProdutoDoCard } from './CardDoProduto';

export interface ProdutoDoPdv {
  readonly id: string;
  readonly nome: string;
  readonly categoriaId: string | null;
  readonly ativo: boolean;
  /** O documento como a tela antiga o recebe: é o que vai para o carrinho. */
  readonly documento: ObjetoDeTelaV1;
}

export interface GrupoDoPdv {
  readonly id: string;
  readonly nome: string;
  readonly produtos: readonly ProdutoDoPdv[];
}

const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');

export const produtosDoPdvV1 = (lista: ListaDeTelaV1): ProdutoDoPdv[] =>
  lista.map((p) => ({
    id: p.id,
    nome: texto(p['nome']),
    categoriaId: texto(p['categoriaId']) || null,
    ativo: p['ativo'] !== false,
    documento: p,
  }));

/** A foto do produto: o 1º campo de foto preenchido, como hoje. */
export function fotoDoProdutoV1(produto: ObjetoDeTelaV1): string | null {
  for (const campo of ['fotoUrl', 'foto', 'imagemUrl', 'imagem']) {
    const valor = produto[campo];
    if (valor) return String(valor);
  }
  return null;
}

export const produtoDoCard = (produto: ProdutoDoPdv, regra: RegraDePreco | null): ProdutoDoCard => {
  const preco = resolverPrecoUnitario(itemPrecificavelDeProdutoV1(produto.documento), regra);
  return {
    id: produto.id,
    nome: produto.nome,
    foto: fotoDoProdutoV1(produto.documento),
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
  categorias: ListaDeTelaV1,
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
    categorias.map((c) => ({ id: c.id, nome: texto(c['nome']) })),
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
