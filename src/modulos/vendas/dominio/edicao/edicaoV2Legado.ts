// Tipos, conversores e modo legado da edição de venda v2 (F7-T04; §5.7, S-03, S-04, D-30, E-06).
import type { ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import { taxaDaForma } from '@modulos/pagamentos/publico/dominio';
import { resolverPrecoUnitario, type RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import {
  alocarPeloMaiorResto,
  centavos,
  centavosDeReais,
  minimo,
  multiplicar,
  naoNegativo,
  somar,
  subtrair,
  valorDoAjuste,
  ZERO,
  type Ajuste,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import type { AjusteCalculadoV2 } from '../checkout/etapas';
import { calcularCustoTotal, calcularLucro } from '../checkout/lucro';
import type { AjusteDaVendaV2, ComissaoDaVendaV2, ItemDaVendaV2 } from '../vendaV2';

/** Preparação E-06: motivo da alteração na venda (edição comum ou devolução futura). */
export type MotivoDaEdicaoV2 = 'edicao' | 'devolucao';

export interface ItemEditavelV2 {
  readonly produtoId: string;
  readonly varianteId: string;
  readonly produtoVersao: number | null;
  readonly tipoProduto: string;
  readonly nome: string;
  readonly varianteDescricao: string;
  readonly categoriaId: string | null;
  readonly categoriaNome: string | null;
  readonly colecaoId: string | null;
  readonly colecaoNome: string | null;
  readonly unidade: string;
  readonly quantidade: number;
  readonly precoTabelaCentavos: Centavos;
  readonly precoUnitarioCentavos: Centavos;
  readonly origemPreco: string;
  readonly custoUnitarioCentavos: Centavos;
}

export interface ProdutoParaEdicaoV2 {
  readonly produtoId: string;
  readonly versao: number;
  readonly nome: string;
  readonly precoTabelaCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly ativo: boolean;
  readonly tipo: string;
  readonly unidade: string;
  readonly custoUnitarioCentavos?: Centavos;
}

export interface ContextoDoCalculoDaEdicaoV2 {
  readonly regra: RegraDePreco | null;
  readonly promocoes: readonly Promocao[];
  readonly pagamentos: ConfigDePagamentos;
}

export interface EntradaDaEdicaoV2 {
  readonly legado: boolean;
  readonly versaoMotor: string;
  readonly semContextoHistorico: boolean;
  readonly origemId: string;
  readonly origemOriginalId: string;
  readonly formaId: string;
  readonly formaOriginalId: string;
  readonly itens: readonly ItemEditavelV2[];
  readonly descontoManual: Ajuste | null;
  readonly descontoOriginalCentavos: Centavos;
  readonly taxaOriginalCentavos: Centavos;
  readonly comissaoOriginalCentavos: Centavos;
  readonly descontosDesligados: readonly string[];
  readonly descontoEditadoManualmente: boolean;
  readonly ajustesOriginais?: readonly AjusteDaVendaV2[];
  readonly contexto: ContextoDoCalculoDaEdicaoV2;
}

export interface ResultadoDaEdicaoV2 {
  readonly itens: readonly ItemDaVendaV2[];
  readonly ajustes: readonly AjusteDaVendaV2[];
  readonly ajustesDaTela: readonly AjusteCalculadoV2[];
  readonly comissoes: readonly ComissaoDaVendaV2[];
  readonly subtotalCentavos: Centavos;
  readonly descontoCentavos: Centavos;
  readonly totalCentavos: Centavos;
  readonly taxaCentavos: Centavos;
  readonly comissaoCentavos: Centavos;
  readonly liquidoCentavos: Centavos;
  readonly custoTotalCentavos: Centavos;
  readonly lucroEstimadoCentavos: Centavos;
}

const ORIGEM_PRECO_PARA_V2: Readonly<Record<string, string>> = {
  TABELA_PADRAO: 'TABELA',
  REGRA_ORIGEM_PRODUTO: 'REGRA_PRODUTO',
  REGRA_ORIGEM_COLECAO: 'REGRA_COLECAO',
  REGRA_ORIGEM_CATEGORIA: 'REGRA_CATEGORIA',
  EDICAO_MANUAL: 'MANUAL',
};

export const normalizarOrigemPrecoV2 = (origem: unknown): string => {
  const txt = typeof origem === 'string' && origem ? origem : 'TABELA';
  return ORIGEM_PRECO_PARA_V2[txt] ?? txt;
};

const centavosDeCampo = (emCentavos: unknown, emReais: unknown): Centavos =>
  centavos(
    typeof emCentavos === 'number' && Number.isFinite(emCentavos)
      ? Math.round(emCentavos)
      : centavosDeReais(Number(emReais) || 0),
  );

/** Converte um item gravado (enriquecido ou v1 legado) para edição v2. */
export function itemEditavelDeGravado(item: Readonly<Record<string, unknown>>): ItemEditavelV2 {
  const produtoId = String(item['produtoId'] ?? '');
  const quantidade = Math.max(1, Number(item['quantidade']) || 1);
  const unitario =
    item['precoUnitarioCentavos'] !== undefined || item['precoUnitario'] !== undefined
      ? centavosDeCampo(item['precoUnitarioCentavos'], item['precoUnitario'])
      : item['subtotal'] !== undefined && Number(item['quantidade']) > 0
        ? centavosDeReais(Number(item['subtotal']) / Number(item['quantidade']))
        : ZERO;
  const tabela =
    item['precoTabelaCentavos'] !== undefined || item['precoOriginal'] !== undefined
      ? centavosDeCampo(item['precoTabelaCentavos'], item['precoOriginal'])
      : unitario;
  return {
    produtoId,
    varianteId: typeof item['varianteId'] === 'string' && item['varianteId'] ? item['varianteId'] : produtoId,
    produtoVersao: typeof item['produtoVersao'] === 'number' ? item['produtoVersao'] : 1,
    tipoProduto: typeof item['tipoProduto'] === 'string' && item['tipoProduto'] ? item['tipoProduto'] : 'simples',
    nome: typeof item['nome'] === 'string' && item['nome'] ? item['nome'] : 'Produto',
    varianteDescricao: typeof item['varianteDescricao'] === 'string' ? item['varianteDescricao'] : '',
    categoriaId: typeof item['categoriaId'] === 'string' && item['categoriaId'] ? item['categoriaId'] : null,
    categoriaNome: typeof item['categoriaNome'] === 'string' && item['categoriaNome'] ? item['categoriaNome'] : null,
    colecaoId: typeof item['colecaoId'] === 'string' && item['colecaoId'] ? item['colecaoId'] : null,
    colecaoNome: typeof item['colecaoNome'] === 'string' && item['colecaoNome'] ? item['colecaoNome'] : null,
    unidade: typeof item['unidade'] === 'string' && item['unidade'] ? item['unidade'] : 'un',
    quantidade,
    precoTabelaCentavos: tabela,
    precoUnitarioCentavos: unitario,
    origemPreco: normalizarOrigemPrecoV2(item['origemPreco']),
    custoUnitarioCentavos: centavosDeCampo(item['custoUnitarioCentavos'], item['precoCusto']),
  };
}

/** Cria um item novo a partir do produto na versão da época (`registradaEm`) e da regra da origem (§5.7 #4). */
export function itemEditavelNovo(
  produto: ProdutoParaEdicaoV2,
  regra: RegraDePreco | null,
  nomes: { readonly categoriaNome?: string | null; readonly colecaoNome?: string | null } = {},
): ItemEditavelV2 {
  const resolvido = resolverPrecoUnitario(
    {
      produtoId: produto.produtoId,
      precoTabelaCentavos: produto.precoTabelaCentavos,
      categoriaId: produto.categoriaId,
      colecaoId: produto.colecaoId,
    },
    regra,
  );
  return {
    produtoId: produto.produtoId,
    varianteId: produto.produtoId,
    produtoVersao: produto.versao,
    tipoProduto: produto.tipo || 'simples',
    nome: produto.nome,
    varianteDescricao: '',
    categoriaId: produto.categoriaId,
    categoriaNome: nomes.categoriaNome ?? null,
    colecaoId: produto.colecaoId,
    colecaoNome: nomes.colecaoNome ?? null,
    unidade: produto.unidade || 'un',
    quantidade: 1,
    precoTabelaCentavos: resolvido.precoTabelaCentavos,
    precoUnitarioCentavos: resolvido.precoUnitarioCentavos,
    origemPreco: resolvido.origemPreco,
    custoUnitarioCentavos: produto.custoUnitarioCentavos ?? ZERO,
  };
}

export const alterarQuantidadeEditavel = (item: ItemEditavelV2, quantidade: number): ItemEditavelV2 => ({
  ...item,
  quantidade: Math.max(1, Number(quantidade) || 1),
});

export const alterarPrecoEditavel = (item: ItemEditavelV2, precoCentavos: Centavos): ItemEditavelV2 => ({
  ...item,
  precoUnitarioCentavos: naoNegativo(precoCentavos),
  origemPreco: 'MANUAL',
});

/** Ação manual (S-03): reaplica a cadeia de preço da nova regra da origem nos itens da edição. */
export function reaplicarPrecosDaOrigem(
  itens: readonly ItemEditavelV2[],
  regraNova: RegraDePreco | null,
  tabelaPorProduto?: ReadonlyMap<string, Centavos>,
): ItemEditavelV2[] {
  return itens.map((item) => {
    const precoTabelaCentavos = tabelaPorProduto?.get(item.produtoId) ?? item.precoTabelaCentavos;
    const resolvido = resolverPrecoUnitario(
      {
        produtoId: item.produtoId,
        precoTabelaCentavos,
        categoriaId: item.categoriaId,
        colecaoId: item.colecaoId,
      },
      regraNova,
    );
    return {
      ...item,
      precoTabelaCentavos,
      precoUnitarioCentavos: resolvido.precoUnitarioCentavos,
      origemPreco: resolvido.origemPreco,
    };
  });
}

export function comissaoParaCalculo(
  regra: RegraDePreco | null,
  totalCentavos: Centavos,
  preservar?: Centavos,
): { readonly comissoes: ComissaoDaVendaV2[]; readonly comissaoCentavos: Centavos } {
  const cfg = regra?.comissao ?? null;
  if (regra && cfg) {
    const valor = valorDoAjuste(totalCentavos, cfg);
    return {
      comissaoCentavos: valor,
      comissoes: [
        {
          tipo: 'origem',
          refId: regra.id,
          beneficiarioUid: null,
          config: cfg,
          baseCentavos: totalCentavos,
          valorCentavos: valor,
        },
      ],
    };
  }
  const valor = preservar ?? ZERO;
  return { comissaoCentavos: valor, comissoes: [] };
}

export function custoELucro(
  itens: readonly ItemEditavelV2[],
  totalCentavos: Centavos,
  taxaCentavos: Centavos,
  comissaoCentavos: Centavos,
) {
  const custoTotalCentavos = calcularCustoTotal(
    itens.map((i) => ({ quantidade: i.quantidade, custoUnitarioCentavos: i.custoUnitarioCentavos })),
  );
  return {
    custoTotalCentavos,
    lucroEstimadoCentavos: calcularLucro({
      totalCentavos,
      custoCentavos: custoTotalCentavos,
      taxaCentavos,
      comissaoCentavos,
    }),
  };
}

export const paraAjustesDaTela = (ajustes: readonly AjusteDaVendaV2[]): AjusteCalculadoV2[] =>
  ajustes.map((a) => ({
    ...a,
    baseCentavos: centavos(a.baseCentavos),
    valorCentavos: centavos(a.valorCentavos),
    desligado: false,
  }));

/**
 * Os ajustes gravados da venda, mantidos como estão (F11-T04, AF-04). Se o desconto foi limitado ao subtotal, os
 * valores encolhem na proporção de cada um, pelo maior resto, e passam a somar o desconto limitado.
 */
function ajustesOriginaisLimitados(
  originais: readonly AjusteDaVendaV2[],
  descontoCentavos: Centavos,
): AjusteDaVendaV2[] {
  const valores = originais.map((a) => a.valorCentavos);
  if (valores.reduce((t, v) => t + v, 0) <= descontoCentavos) return originais.map((a) => ({ ...a }));
  const limitados = alocarPeloMaiorResto(descontoCentavos, valores);
  return originais.map((a, i) => ({ ...a, valorCentavos: limitados[i] ?? 0 }));
}

export function calcularModoLegado(entrada: EntradaDaEdicaoV2): ResultadoDaEdicaoV2 {
  const subtotais = entrada.itens.map((i) => multiplicar(i.precoUnitarioCentavos, i.quantidade));
  const subtotalCentavos = somar(...subtotais);
  const manual = entrada.descontoManual;
  const descontoPedido = entrada.descontoEditadoManualmente
    ? manual
      ? valorDoAjuste(subtotalCentavos, manual)
      : ZERO
    : entrada.descontoOriginalCentavos;
  // F11-T04 (AF-04): o desconto nunca passa do subtotal, para `subtotal − desconto = total` fechar ao remover itens.
  const descontoCentavos = naoNegativo(minimo(descontoPedido, subtotalCentavos));
  const alocados = alocarPeloMaiorResto(descontoCentavos, subtotais).map(centavos);
  const totalCentavos = naoNegativo(subtrair(subtotalCentavos, descontoCentavos));

  const taxaCentavos =
    entrada.formaId !== entrada.formaOriginalId
      ? taxaDaForma(entrada.contexto.pagamentos, entrada.formaId, totalCentavos)
      : entrada.taxaOriginalCentavos;
  const origemTrocada = entrada.origemId !== entrada.origemOriginalId;
  const { comissoes, comissaoCentavos } = comissaoParaCalculo(
    entrada.contexto.regra,
    totalCentavos,
    origemTrocada ? ZERO : entrada.comissaoOriginalCentavos,
  );
  const liquidoCentavos = subtrair(totalCentavos, taxaCentavos);

  const ajustes: AjusteDaVendaV2[] = entrada.descontoEditadoManualmente
    ? descontoCentavos > 0
      ? [
          {
            chave: 'manual',
            tipo: 'MANUAL',
            refId: null,
            nome: 'Desconto manual',
            config: manual ?? { modo: 'valor', centavos: descontoCentavos },
            baseCentavos: subtotalCentavos,
            valorCentavos: descontoCentavos,
            automatico: false,
          },
        ]
      : []
    : ajustesOriginaisLimitados(entrada.ajustesOriginais ?? [], descontoCentavos);

  const itens: ItemDaVendaV2[] = entrada.itens.map((item, idx) => {
    const sub = subtotais[idx] ?? ZERO;
    const alloc = alocados[idx] ?? ZERO;
    return {
      produtoId: item.produtoId,
      varianteId: item.varianteId,
      produtoVersao: item.produtoVersao,
      tipoProduto: item.tipoProduto,
      nome: item.nome,
      varianteDescricao: item.varianteDescricao,
      categoriaId: item.categoriaId,
      categoriaNome: item.categoriaNome,
      colecaoId: item.colecaoId,
      colecaoNome: item.colecaoNome,
      unidade: item.unidade,
      quantidade: item.quantidade,
      precoTabelaCentavos: item.precoTabelaCentavos,
      precoUnitarioCentavos: item.precoUnitarioCentavos,
      origemPreco: item.origemPreco,
      subtotalCentavos: sub,
      descontoAlocadoCentavos: alloc,
      totalCentavos: naoNegativo(subtrair(sub, alloc)),
    };
  });

  return {
    itens,
    ajustes,
    ajustesDaTela: paraAjustesDaTela(ajustes),
    comissoes,
    subtotalCentavos,
    descontoCentavos,
    totalCentavos,
    taxaCentavos,
    comissaoCentavos,
    liquidoCentavos,
    ...custoELucro(entrada.itens, totalCentavos, taxaCentavos, comissaoCentavos),
  };
}
