// Conversão do payload `checkout@2` do PDV (`VendaDoPdvV2`) → conteúdo da `VendaV2` (F7-T02).
// Preserva centavos exatos, ajustes, comissões e alocações calculadas pelo motor, enriquecendo apenas referências.
// Desde a F13-T06 (AF-25), é o único caminho do `registrar`: a venda no formato da tela de hoje saiu do app.
import type { VendaDoPdvV2 } from '../dominio/checkout/vendaDoPdvV2';
import type { AjusteDaVendaV2, ComissaoDaVendaV2, ItemDaVendaV2, VendaV2 } from '../dominio/vendaV2';
import { primeiroTexto } from './documentoGravado';

/** A versão, o tipo e a unidade do produto da linha (a variante única tem o id dele, D-51). */
export interface ProdutoDaLinha {
  readonly versao: number | null;
  readonly tipo: string;
  readonly unidade: string;
}

/** O que a conversão sabe do catálogo, pelo cache: o nome da categoria e da coleção e o produto da linha. */
export interface ReferenciasDoCatalogo {
  readonly categorias: ReadonlyMap<string, string>;
  readonly colecoes: ReadonlyMap<string, string>;
  /** Sem o produto no cache: `null`, e a linha fica com `null`, `simples` e `un`. */
  readonly produto: (produtoId: string) => ProdutoDaLinha | null;
}

export type ConteudoDaVendaV2 = Pick<
  VendaV2,
  | 'pagamentos'
  | 'itens'
  | 'ajustes'
  | 'comissoes'
  | 'subtotalCentavos'
  | 'descontoCentavos'
  | 'totalCentavos'
  | 'taxaCentavos'
  | 'comissaoCentavos'
  | 'liquidoCentavos'
  | 'itensQtd'
  | 'estoqueAplicado'
  | 'categoriaIds'
  | 'colecaoIds'
  | 'semCategoria'
  | 'semColecao'
  | 'observacoes'
>;

export function conteudoDoPdvV2(doc: VendaDoPdvV2, referencias: ReferenciasDoCatalogo): ConteudoDaVendaV2 {
  const forma = primeiroTexto(doc.formaPagamento) || 'pix';
  const itens: ItemDaVendaV2[] = doc.itens.map((i) => {
    const produto = referencias.produto(i.produtoId);
    return {
      produtoId: i.produtoId,
      varianteId: i.produtoId,
      produtoVersao: produto?.versao ?? null,
      tipoProduto: produto?.tipo ?? 'simples',
      nome: primeiroTexto(i.nome).slice(0, 200),
      varianteDescricao: '',
      categoriaId: i.categoriaId,
      categoriaNome: i.categoriaId ? (referencias.categorias.get(i.categoriaId) ?? null) : null,
      colecaoId: i.colecaoId,
      colecaoNome: i.colecaoId ? (referencias.colecoes.get(i.colecaoId) ?? null) : null,
      unidade: produto?.unidade ?? 'un',
      quantidade: i.quantidade,
      precoTabelaCentavos: i.precoTabelaCentavos,
      precoUnitarioCentavos: i.precoUnitarioCentavos,
      origemPreco: i.origemPreco,
      subtotalCentavos: i.subtotalCentavos,
      descontoAlocadoCentavos: i.descontoAlocadoCentavos,
      totalCentavos: i.totalCentavos,
    };
  });
  const unicos = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))];
  return {
    pagamentos: [{ forma, valorCentavos: doc.totalCentavos, parcelas: 1, transacao: null }],
    itens,
    ajustes: doc.ajustes as readonly AjusteDaVendaV2[],
    comissoes: doc.comissoes as readonly ComissaoDaVendaV2[],
    subtotalCentavos: doc.subtotalCentavos,
    descontoCentavos: doc.descontoCentavos,
    totalCentavos: doc.totalCentavos,
    taxaCentavos: doc.taxaCentavos,
    comissaoCentavos: doc.comissaoCentavos,
    liquidoCentavos: doc.liquidoCentavos,
    itensQtd: doc.itensQtd,
    estoqueAplicado: [],
    categoriaIds: unicos(itens.map((l) => l.categoriaId)),
    colecaoIds: unicos(itens.map((l) => l.colecaoId)),
    semCategoria: itens.some((l) => !l.categoriaId),
    semColecao: itens.some((l) => !l.colecaoId),
    observacoes: primeiroTexto(doc.observacoes).slice(0, 2000),
  };
}
