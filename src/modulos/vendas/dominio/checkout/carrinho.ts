// Carrinho do PDV no `checkout@1` (F2-T06; PDVVEN-04, PDVVEN-05, PDVVEN-10). Reproduz o PDV de hoje (PDVView:404-483).
import { multiplicar, somar, ZERO, type Centavos } from '@plataforma/dominio/dinheiro';
import {
  itemPrecificavelDoProduto,
  resolverPrecoUnitario,
  type ElosDePreco,
  type ProdutoPrecificavel,
  type ItemPrecificavel,
  type PrecoResolvido,
  type RegraDePreco,
} from '@modulos/precificacao/publico/dominio';
import type { LinhaParaPromocao } from '@modulos/promocoes/publico/dominio';

/** Produto como o carrinho precisa dele: o que a cadeia de preço usa, mais nome e custo. */
export interface ProdutoDoCarrinho extends ItemPrecificavel {
  readonly nome: string;
  readonly precoCustoCentavos: Centavos;
}

/** O produto do catálogo → produto do carrinho (F13-T05), em centavos; sem custo, zero, como o PDV grava. */
export const produtoDoCarrinho = (
  produto: ProdutoPrecificavel & { readonly nome: string; readonly custoCentavos: Centavos | null },
): ProdutoDoCarrinho => ({
  ...itemPrecificavelDoProduto(produto),
  nome: produto.nome,
  precoCustoCentavos: produto.custoCentavos ?? ZERO,
});

export interface ItemDoCarrinho {
  readonly produtoId: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly preco: PrecoResolvido;
  readonly precoCustoCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
}

/** Subtotal da linha: preço unitário × quantidade (inteiro: igual ao float de hoje, sem arredondar). */
export const subtotalDoItem = (item: ItemDoCarrinho): Centavos =>
  multiplicar(item.preco.precoUnitarioCentavos, item.quantidade);

export const subtotalDoCarrinho = (itens: readonly ItemDoCarrinho[]): Centavos => somar(...itens.map(subtotalDoItem));

export const quantidadeDeItens = (itens: readonly ItemDoCarrinho[]): number =>
  itens.reduce((total, item) => total + item.quantidade, 0);

/**
 * Adiciona uma unidade do produto. Se ele já está no carrinho, soma 1 e reaplica o preço resolvido agora
 * (como hoje: o preço do item acompanha a regra no momento do clique).
 */
export function adicionarAoCarrinho(
  itens: readonly ItemDoCarrinho[],
  produto: ProdutoDoCarrinho,
  regra: RegraDePreco | null,
  elos: ElosDePreco,
): ItemDoCarrinho[] {
  const preco = resolverPrecoUnitario(produto, regra, elos);
  if (itens.some((i) => i.produtoId === produto.produtoId)) {
    return itens.map((i) => (i.produtoId === produto.produtoId ? { ...i, preco, quantidade: i.quantidade + 1 } : i));
  }
  return [
    ...itens,
    {
      produtoId: produto.produtoId,
      nome: produto.nome,
      quantidade: 1,
      preco,
      precoCustoCentavos: produto.precoCustoCentavos,
      categoriaId: produto.categoriaId,
      colecaoId: produto.colecaoId,
    },
  ];
}

/** Soma `delta` à quantidade, sem recalcular o preço; com quantidade 0 ou menos, o item sai. */
export function alterarQuantidade(
  itens: readonly ItemDoCarrinho[],
  produtoId: string,
  delta: number,
): ItemDoCarrinho[] {
  return itens.flatMap((i) => {
    if (i.produtoId !== produtoId) return [i];
    const quantidade = i.quantidade + delta;
    return quantidade <= 0 ? [] : [{ ...i, quantidade }];
  });
}

/**
 * Depois da venda gravada (M10): tira do carrinho só o que foi vendido. Um item posto durante a gravação (ou a
 * quantidade a mais de um item vendido) continua no carrinho; antes, o carrinho inteiro era limpo.
 */
export function descartarVendaEnviada(
  atuais: readonly ItemDoCarrinho[],
  enviados: readonly ItemDoCarrinho[],
): ItemDoCarrinho[] {
  const vendidos = new Map(enviados.map((i) => [i.produtoId, i.quantidade]));
  return atuais.flatMap((i) => {
    const quantidade = i.quantidade - (vendidos.get(i.produtoId) ?? 0);
    return quantidade <= 0 ? [] : [{ ...i, quantidade }];
  });
}

/**
 * A regra da origem mudou (PDVVEN-04): cada item ganha o preço da nova regra, a partir do produto atual.
 * Um item cujo produto não está mais na lista fica como está.
 */
export function reprecificarCarrinho(
  itens: readonly ItemDoCarrinho[],
  produtos: ReadonlyMap<string, ItemPrecificavel>,
  regra: RegraDePreco | null,
  elos: ElosDePreco,
): ItemDoCarrinho[] {
  return itens.map((i) => {
    const produto = produtos.get(i.produtoId);
    return produto ? { ...i, preco: resolverPrecoUnitario(produto, regra, elos) } : i;
  });
}

export const linhaParaPromocao = (item: ItemDoCarrinho): LinhaParaPromocao => ({
  produtoId: item.produtoId,
  categoriaId: item.categoriaId,
  colecaoId: item.colecaoId,
  quantidade: item.quantidade,
  subtotalCentavos: subtotalDoItem(item),
});
