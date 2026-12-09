// Edição de venda como é hoje (F2-T06; EditSaleModal:31-88, 140-265; VENEDI-*; bugs A9 e M19, documentados).
// Os itens existentes mantêm o preço gravado; o desconto é um valor em R$ digitado; taxa e configuração da taxa
// são copiadas da venda original (A9: trocar a forma de pagamento não muda a taxa). A edição v2 é o plano §5.7.
import {
  centavosDeReais,
  multiplicar,
  naoNegativo,
  reaisDeCentavos,
  somar,
  subtrair,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import type { NaturezaDoDesconto } from '../checkout/checkoutV1';

/** Origem do preço como a venda v1 grava (`origemPreco`). */
export type OrigemPrecoV1 = string;

export interface ItemDaEdicao {
  readonly produtoId: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly precoUnitarioCentavos: Centavos;
  readonly precoOriginalCentavos: Centavos;
  readonly origemPreco: OrigemPrecoV1;
  readonly regraPrecoId: string | null;
  readonly regraPrecoNome: string | null;
  readonly precoCustoCentavos: Centavos;
  readonly categoriaId: string;
  readonly colecaoId: string;
}

type Documento = Readonly<Record<string, unknown>>;
const reais = (v: unknown): Centavos => centavosDeReais(Number(v) || 0);
const textoOu = (v: unknown, padrao: string): string => (v ? String(v) : padrao);
const textoOuNulo = (v: unknown): string | null => (v ? String(v) : null);

/**
 * Item gravado → item da tela de edição (EditSaleModal:38-51): quantidade ausente ou 0 vira 1; sem preço unitário,
 * ele sai de subtotal ÷ quantidade; sem preço original, vale o unitário gravado.
 */
export function itemDaEdicaoDeLegado(item: Documento): ItemDaEdicao {
  const quantidade = Number(item['quantidade'] || 1);
  const qtdGravada = Number(item['quantidade']);
  const subtotal = Number(item['subtotal']);
  const unitario =
    item['precoUnitario'] !== undefined
      ? Number(item['precoUnitario'])
      : subtotal && qtdGravada
        ? subtotal / qtdGravada
        : 0;
  return {
    produtoId: textoOu(item['produtoId'], ''),
    nome: textoOu(item['nome'], 'Produto'),
    quantidade,
    precoUnitarioCentavos: reais(unitario),
    precoOriginalCentavos: reais(item['precoOriginal'] !== undefined ? item['precoOriginal'] : item['precoUnitario']),
    origemPreco: textoOu(item['origemPreco'], 'TABELA_PADRAO'),
    regraPrecoId: textoOuNulo(item['regraPrecoId']),
    regraPrecoNome: textoOuNulo(item['regraPrecoNome']),
    precoCustoCentavos: reais(item['precoCusto']),
    categoriaId: textoOu(item['categoriaId'], ''),
    colecaoId: textoOu(item['colecaoId'], ''),
  };
}

/** Produto adicionado na edição: entra pelo preço de tabela, sem a regra da origem (M19, VENEDI-06). */
export function itemNovoDaEdicaoV1(produto: {
  readonly produtoId: string;
  readonly nome: string;
  readonly precoTabelaCentavos: Centavos;
  readonly precoCustoCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
}): ItemDaEdicao {
  return {
    produtoId: produto.produtoId,
    nome: produto.nome,
    quantidade: 1,
    precoUnitarioCentavos: produto.precoTabelaCentavos,
    precoOriginalCentavos: produto.precoTabelaCentavos,
    origemPreco: 'TABELA_PADRAO',
    regraPrecoId: null,
    regraPrecoNome: null,
    precoCustoCentavos: produto.precoCustoCentavos,
    categoriaId: produto.categoriaId ?? '',
    colecaoId: produto.colecaoId ?? '',
  };
}

/** Preço digitado na edição: nunca negativo, e passa a ser preço manual. */
export const editarPrecoV1 = (item: ItemDaEdicao, preco: Centavos): ItemDaEdicao => ({
  ...item,
  precoUnitarioCentavos: naoNegativo(preco),
  origemPreco: 'EDICAO_MANUAL',
});

/** Quantidade digitada na edição: pelo menos 1 (inválida vira 1). */
export const editarQuantidadeV1 = (item: ItemDaEdicao, quantidade: number): ItemDaEdicao => ({
  ...item,
  quantidade: Math.max(1, Number(quantidade) || 1),
});

export interface TotaisDaEdicaoV1 {
  readonly subtotalCentavos: Centavos;
  readonly totalCentavos: Centavos;
  readonly custoCentavos: Centavos;
  /** Total − custo, **sem** a taxa (a lista de vendas desconta a taxa: duas fórmulas, Q-02). */
  readonly lucroEstimadoCentavos: Centavos;
  readonly liquidoCentavos: Centavos;
}

/**
 * Totais da edição. O desconto pode passar do subtotal (o total fica em 0 e o desconto é gravado como digitado).
 * O líquido desconta a taxa original quando a venda já tinha o campo `valorLiquido`; senão, é o total.
 */
export function totaisDaEdicaoV1(
  itens: readonly ItemDaEdicao[],
  descontoCentavos: Centavos,
  taxaOriginal: { readonly taxaCentavos: Centavos; readonly tinhaLiquido: boolean },
): TotaisDaEdicaoV1 {
  const subtotalCentavos = somar(...itens.map((i) => multiplicar(i.precoUnitarioCentavos, i.quantidade)));
  const totalCentavos = naoNegativo(subtrair(subtotalCentavos, descontoCentavos));
  const custoCentavos = somar(...itens.map((i) => multiplicar(i.precoCustoCentavos, i.quantidade)));
  return {
    subtotalCentavos,
    totalCentavos,
    custoCentavos,
    lucroEstimadoCentavos: subtrair(totalCentavos, custoCentavos),
    liquidoCentavos: taxaOriginal.tinhaLiquido ? subtrair(totalCentavos, taxaOriginal.taxaCentavos) : totalCentavos,
  };
}

/** Item da edição → item gravado (EditSaleModal:251-264): preços em reais e o subtotal recalculado. */
export function itemGravadoDaEdicaoV1(item: ItemDaEdicao) {
  return {
    produtoId: item.produtoId,
    nome: item.nome,
    quantidade: item.quantidade,
    precoUnitario: reaisDeCentavos(item.precoUnitarioCentavos),
    precoOriginal: reaisDeCentavos(item.precoOriginalCentavos),
    origemPreco: item.origemPreco,
    regraPrecoId: item.regraPrecoId,
    regraPrecoNome: item.regraPrecoNome,
    precoCusto: reaisDeCentavos(item.precoCustoCentavos),
    subtotal: reaisDeCentavos(multiplicar(item.precoUnitarioCentavos, item.quantidade)),
    categoriaId: item.categoriaId,
    colecaoId: item.colecaoId,
  };
}

/** Natureza nova do desconto, só quando ele mudou na edição (senão a auditoria da venda fica como estava). */
export const naturezaDaEdicaoV1 = (novo: Centavos, original: Centavos): NaturezaDoDesconto | null =>
  novo === original ? null : novo > 0 ? 'MANUAL' : 'NENHUM';
