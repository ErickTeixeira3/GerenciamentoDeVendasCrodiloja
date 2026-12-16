// Conversão do payload `checkout@2` do PDV (`VendaDoPdvV2`) → conteúdo da `VendaV2` (F7-T02).
// Preserva centavos exatos, ajustes, comissões e alocações calculadas pelo motor, enriquecendo apenas referências.
import type { VendaDoPdvV2 } from '../dominio/checkout/vendaDoPdvV2';
import type { AjusteDaVendaV2, ComissaoDaVendaV2, ItemDaVendaV2, VendaV2 } from '../dominio/vendaV2';
import { primeiroTexto, type ReferenciasDaTela } from './vendaDaTelaV1';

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

export const ehVendaDoPdvV2 = (doc: Readonly<Record<string, unknown>>): doc is VendaDoPdvV2 =>
  doc['versaoMotor'] === 'checkout@2' && Array.isArray(doc['itens']) && Array.isArray(doc['ajustes']);

export function conteudoDoPdvV2(doc: VendaDoPdvV2, referencias: ReferenciasDaTela): ConteudoDaVendaV2 {
  const forma = primeiroTexto(doc.formaPagamento) || 'pix';
  const itens: ItemDaVendaV2[] = doc.itens.map((i) => {
    const produto = referencias.produto?.(i.produtoId) ?? null;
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
