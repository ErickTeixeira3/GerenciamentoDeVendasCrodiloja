// Venda v2 → formato da tela de hoje (v1: o documento que o `vendaDoPdvV1`, a edição e o cancelamento da R4 gravam)
// (F6-T02.e; D-29, D-84). Uma implementação só: o repositório v2 entrega o histórico às telas por aqui, e a reversão da
// virada (`scripts/migrations/lib/reversaoVendas.ts`, F6-T08) monta as vendas que voltam para a raiz com as mesmas
// funções. Funções puras sobre o documento gravado; o custo do item vem de quem chama (só quem vê custo, D-29).
import { naturezaDosAjustesV2 } from '../dominio/eventosV2';

type Documento = Readonly<Record<string, unknown>>;

export const reaisDeCentavosGravados = (centavos: unknown): number => (Number(centavos) || 0) / 100;
export const textoGravado = (v: unknown): string => (typeof v === 'string' ? v : '');
export const listaGravada = (v: unknown): Documento[] => (Array.isArray(v) ? (v as Documento[]) : []);

/** `origemPreco` v2 → v1 (o inverso do da M012; `precificacao/dominio/legado.ts` da R4). */
const ORIGEM_DO_PRECO_V1: Readonly<Record<string, string>> = {
  TABELA: 'TABELA_PADRAO',
  REGRA_PRODUTO: 'REGRA_ORIGEM_PRODUTO',
  REGRA_COLECAO: 'REGRA_ORIGEM_COLECAO',
  REGRA_CATEGORIA: 'REGRA_ORIGEM_CATEGORIA',
  MANUAL: 'EDICAO_MANUAL',
};

/** `Ajuste` v2 gravado → `{ tipo, valor }` da tela (`pct` em %, `val` em reais); sem configuração, o valor aplicado. */
export function ajusteGravadoParaTelaV1(
  config: unknown,
  valorCentavos: number,
): { tipo: 'pct' | 'val'; valor: number } {
  const c = config as Documento | null;
  if (c?.['modo'] === 'percentual') return { tipo: 'pct', valor: (Number(c['bp']) || 0) / 100 };
  if (c?.['modo'] === 'valor') return { tipo: 'val', valor: reaisDeCentavosGravados(c['centavos']) };
  return { tipo: 'val', valor: reaisDeCentavosGravados(valorCentavos) };
}

const configurado = (config: unknown, valor: number) => {
  const { tipo, valor: v } = ajusteGravadoParaTelaV1(config, valor);
  return { tipo, valorConfigurado: v };
};

/** A `auditoriaDesconto` da tela (`vendaDoPdvV1`) a partir dos `ajustes` da venda v2. */
export function auditoriaDoDescontoV1(v: Documento): Documento {
  const ajustes = listaGravada(v['ajustes']);
  const desconto = Number(v['descontoCentavos']) || 0;
  const de = (tipo: string) => ajustes.filter((a) => a['tipo'] === tipo);
  const manual = de('MANUAL')[0];
  const regra = de('DESCONTO_REGRA')[0];
  const forma = de('FORMA_PAGAMENTO')[0];
  const promocoes = de('PROMOCAO');
  const automatico = ajustes
    .filter((a) => a['automatico'] === true)
    .reduce((t, a) => t + Number(a['valorCentavos']), 0);
  const natureza = naturezaDosAjustesV2(ajustes, desconto);
  const entrada = manual ?? regra;
  return {
    valorTotalDesconto: reaisDeCentavosGravados(desconto),
    natureza,
    foiEditadoManualmente: natureza === 'MANUAL',
    valorCalculadoAutomatico: reaisDeCentavosGravados(automatico),
    inputInformado: entrada
      ? ajusteGravadoParaTelaV1(entrada['config'], Number(entrada['valorCentavos']))
      : { tipo: 'val', valor: 0 },
    promocoesAplicadas: promocoes.map((p) => ({
      id: textoGravado(p['refId']),
      nome: textoGravado(p['nome']),
      desconto: reaisDeCentavosGravados(p['valorCentavos']),
    })),
    descontoFormaPagamento: forma
      ? {
          forma: textoGravado(forma['refId']),
          ...configurado(forma['config'], Number(forma['valorCentavos'])),
          descontoCalculado: reaisDeCentavosGravados(forma['valorCentavos']),
        }
      : null,
    descontoRegraOrigem: regra
      ? {
          regraId: textoGravado(regra['refId']),
          origemNome: textoGravado(v['origemNome']),
          ...configurado(regra['config'], Number(regra['valorCentavos'])),
        }
      : null,
  };
}

/** O custo unitário (centavos) de um item, dado por quem chama; sem custo (quem não vê custo, D-29): 0. */
export type CustoDoItem = (item: Documento) => number;

/**
 * Custo unitário de um item: o gravado na venda (`VendasCustos`), senão o do produto (`ProdutosCustos.porVariante`):
 * o vigente no instante `em`, pelo histórico, quando ele é dado; senão o de hoje. Nada disso: 0.
 */
export function custoDoItemV2(
  item: Documento,
  custoDaVenda: Documento | null | undefined,
  custoDoProduto: Documento | null | undefined,
  em?: Date,
): number {
  const daVenda = listaGravada(custoDaVenda?.['itens']).find(
    (c) => c['varianteId'] === item['varianteId'] || c['produtoId'] === item['produtoId'],
  );
  if (daVenda) return Number(daVenda['custoUnitarioCentavos']) || 0;
  const porVariante = custoDoProduto?.['porVariante'] as Documento | undefined;
  const daVariante = porVariante?.[textoGravado(item['varianteId'])] as Documento | undefined;
  if (em) {
    const vigentes = listaGravada(daVariante?.['historico']).filter((h) => {
      const desde = instanteGravado(h['desde']);
      return desde !== null && desde.getTime() <= em.getTime();
    });
    const vigente = vigentes[vigentes.length - 1];
    if (vigente) return Number(vigente['custoCentavos']) || 0;
  }
  return Number(daVariante?.['custoCentavos']) || 0;
}

/** Instante gravado (`Timestamp`, `Date` ou `{ seconds }`) → `Date`; senão `null`. */
export function instanteGravado(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (typeof v !== 'object' || v === null) return null;
  if ('toDate' in v && typeof v.toDate === 'function') return (v as { toDate(): Date }).toDate();
  if ('seconds' in v && typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  return null;
}

/** Itens no formato da tela (`itemDaVendaV1`): preços em reais e `''` sem categoria ou coleção. */
export function itensParaTelaV1(v: Documento, custoDoItem: CustoDoItem): Documento[] {
  const regraId = ((v['contextoPreco'] as Documento | null)?.['regra'] as Documento | null)?.['id'] ?? null;
  return listaGravada(v['itens']).map((i) => {
    const origem = textoGravado(i['origemPreco']);
    return {
      produtoId: textoGravado(i['produtoId']),
      nome: textoGravado(i['nome']),
      precoUnitario: reaisDeCentavosGravados(i['precoUnitarioCentavos']),
      precoOriginal: reaisDeCentavosGravados(i['precoTabelaCentavos']),
      origemPreco: ORIGEM_DO_PRECO_V1[origem] ?? 'TABELA_PADRAO',
      regraPrecoId: origem.startsWith('REGRA_') ? (regraId as string | null) : null,
      regraPrecoNome: null,
      precoCusto: reaisDeCentavosGravados(custoDoItem(i)),
      categoriaId: textoGravado(i['categoriaId']),
      colecaoId: textoGravado(i['colecaoId']),
      quantidade: Number(i['quantidade']) || 0,
      subtotal: reaisDeCentavosGravados(i['subtotalCentavos']),
    };
  });
}

/** Os campos de conteúdo da venda na tela (os que a edição de hoje grava), a partir da v2. */
export function conteudoParaTelaV1(v: Documento, custoDoItem: CustoDoItem): Documento {
  const forma = textoGravado(listaGravada(v['pagamentos'])[0]?.['forma']);
  return {
    eventoId: textoGravado(v['origemId']),
    eventoNome: textoGravado(v['origemNome']),
    origemId: textoGravado(v['origemId']),
    origemNome: textoGravado(v['origemNome']),
    formaPagamento: forma,
    comissao: reaisDeCentavosGravados(v['comissaoCentavos']),
    taxaPagamento: reaisDeCentavosGravados(v['taxaCentavos']),
    valorLiquido: reaisDeCentavosGravados(v['liquidoCentavos']),
    itens: itensParaTelaV1(v, custoDoItem),
    subtotal: reaisDeCentavosGravados(v['subtotalCentavos']),
    desconto: reaisDeCentavosGravados(v['descontoCentavos']),
    valorTotal: reaisDeCentavosGravados(v['totalCentavos']),
    observacoes: textoGravado(v['observacoes']),
  };
}

/** O id da regra usada na venda (`contextoPreco.regra`), como a tela grava em `regraPrecoId`. */
export const regraDaVendaV2 = (v: Documento): string | null =>
  (((v['contextoPreco'] as Documento | null)?.['regra'] as Documento | null)?.['id'] as string | undefined) ?? null;

/**
 * A venda v2 como a tela de hoje a recebe (o `{ id, ...dados }` do `subscribeSales`): o conteúdo, a auditoria do
 * desconto, o depósito, a hora da venda em `criadoEm` (o relógio do aparelho, que vale também offline) e a venda
 * cancelada como excluída (`cancelada` e `excluido`), para sair da lista de ativas.
 */
export function vendaParaTelaV1(id: string, v: Documento, custoDoItem: CustoDoItem): Documento {
  const cancelada = v['status'] === 'cancelada';
  const cancelamento = (v['cancelamento'] as Documento | null) ?? null;
  const motivo = textoGravado(cancelamento?.['motivo']);
  return {
    id,
    ...conteudoParaTelaV1(v, custoDoItem),
    depositoId: textoGravado(v['depositoId']),
    depositoNome: textoGravado(v['depositoNome']),
    regraPrecoId: regraDaVendaV2(v),
    taxaPagamentoConfig: null,
    auditoriaDesconto: auditoriaDoDescontoV1(v),
    criadoPor: textoGravado(v['vendedorNome']),
    criadoPorUid: textoGravado(v['vendedorUid']),
    criadoEm: v['registradaEm'],
    atualizadoEm: v['atualizadoEm'],
    appVersao: v['appVersao'] ?? null,
    codigo: textoGravado(v['codigo']),
    versao: Number(v['versao']) || 0,
    cancelada,
    excluido: cancelada,
    ...(cancelada
      ? {
          excluidoEm: cancelamento?.['em'] ?? v['atualizadoEm'],
          excluidoPorUid: textoGravado(cancelamento?.['porUid']),
          ...(motivo ? { motivoCancelamento: motivo } : {}),
        }
      : {}),
  };
}
