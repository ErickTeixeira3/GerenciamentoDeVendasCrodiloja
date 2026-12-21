// As conversões puras da edição de venda na tela (F5-T04.b, F7-T04, F11-T04): o desconto que o campo mostra, os ajustes
// gravados, a prévia do estoque com a conta da gravação e o documento que vai para `vendas.editar`.
import { origemPrecoV1, type OrigemPreco } from '@modulos/precificacao/publico/dominio';
import { centavos, reaisDeCentavos, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import type { ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import type { DocumentoDaVendaV1 } from '../../../aplicacao/vendasV2';
import { naturezaDaEdicaoV1 } from '../../../dominio/edicao/edicaoV1';
import { itemEditavelDeGravado, type ItemEditavelV2, type ResultadoDaEdicaoV2 } from '../../../dominio/edicao/edicaoV2';
import { estoqueAplicadoDaVendaV2, previaDaEdicaoV2 } from '../../../dominio/estoqueDaVendaV2';
import type { AjusteDaVendaV2, EstoqueAplicadoV2, ReferenciaVersionadaV2 } from '../../../dominio/vendaV2';

export const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');
export const listaDe = (valor: unknown): readonly Readonly<Record<string, unknown>>[] =>
  Array.isArray(valor) ? (valor as Readonly<Record<string, unknown>>[]) : [];
const inteiro = (valor: unknown): number => Math.round(Number(valor) || 0);

const ORIGEM_LEGACY: Readonly<Record<string, OrigemPreco>> = {
  TABELA: 'TABELA',
  REGRA_PRODUTO: 'REGRA_PRODUTO',
  REGRA_COLECAO: 'REGRA_COLECAO',
  REGRA_CATEGORIA: 'REGRA_CATEGORIA',
  MANUAL: 'MANUAL',
};

/** Os ajustes gravados na venda, para o modo legado preservá-los (F11-T04, AF-04). */
export const ajustesGravados = (venda: ObjetoDeTelaV1): AjusteDaVendaV2[] =>
  listaDe(venda['ajustes']).map((a) => ({
    chave: texto(a['chave']),
    tipo: texto(a['tipo']),
    refId: typeof a['refId'] === 'string' ? a['refId'] : null,
    nome: texto(a['nome']),
    config: (a['config'] as Ajuste | null | undefined) ?? null,
    baseCentavos: inteiro(a['baseCentavos']),
    valorCentavos: inteiro(a['valorCentavos']),
    automatico: a['automatico'] === true,
  }));

/**
 * O valor, em reais, com que o campo de desconto abre: o do desconto manual da venda (F11-T04, AF-05). Antes, sem
 * desconto manual em valor, abria com o desconto total, que inclui os automáticos.
 */
export function descontoInicialDoCampo(venda: ObjetoDeTelaV1, manual: Ajuste | null): number {
  if (manual?.modo === 'valor') return reaisDeCentavos(manual.centavos);
  const gravado = listaDe(venda['ajustes']).find((a) => a['tipo'] === 'MANUAL');
  return gravado ? reaisDeCentavos(centavos(inteiro(gravado['valorCentavos']))) : 0;
}

/** Uma linha da prévia do estoque na tela. `deposito` só aparece quando a edição mexe em mais de um depósito. */
export interface LinhaDaPreviaDaTela {
  readonly chave: string;
  readonly nome: string;
  readonly deposito: 'venda' | 'novo' | null;
  readonly quantidadeOriginal: number;
  readonly quantidadeNova: number;
  /** Positivo devolve ao estoque; negativo baixa. */
  readonly delta: number;
}

/** O que a venda gravada baixou. Sem o campo (objeto de tela antigo), as linhas gravadas no depósito da venda. */
function estoqueGravado(venda: ObjetoDeTelaV1, depositoDaVenda: string): EstoqueAplicadoV2[] {
  if (!Array.isArray(venda['estoqueAplicado'])) {
    return estoqueAplicadoDaVendaV2(listaDe(venda['itens']).map(itemEditavelDeGravado), depositoDaVenda);
  }
  return listaDe(venda['estoqueAplicado']).map((e) => ({
    varianteId: texto(e['varianteId']),
    depositoId: texto(e['depositoId']),
    loteId: typeof e['loteId'] === 'string' ? e['loteId'] : null,
    quantidade: inteiro(e['quantidade']),
  }));
}

/**
 * A prévia do estoque com a mesma conta da gravação (VENEDI-09; F11-T04, AF-05): o `estoqueAplicado` gravado contra o
 * das linhas editadas no depósito de destino (o da nova origem, se ela trocou; senão, o da venda).
 */
export function previaDaTela(
  venda: ObjetoDeTelaV1,
  itens: readonly ItemEditavelV2[],
  depositoNovoId: string | null | undefined,
): LinhaDaPreviaDaTela[] {
  const depositoDaVenda = texto(venda['depositoId']);
  const destino = depositoNovoId || depositoDaVenda;
  const linhas = previaDaEdicaoV2(estoqueGravado(venda, depositoDaVenda), estoqueAplicadoDaVendaV2(itens, destino));
  const nomes = new Map<string, string>();
  for (const i of listaDe(venda['itens'])) nomes.set(texto(i['varianteId']) || texto(i['produtoId']), texto(i['nome']));
  for (const i of itens) nomes.set(i.varianteId, i.nome);
  const variosDepositos = new Set(linhas.map((l) => l.depositoId)).size > 1;
  return linhas.map((l) => ({
    chave: JSON.stringify([l.varianteId, l.depositoId]),
    nome: nomes.get(l.varianteId) || 'Produto',
    deposito: variosDepositos ? (l.depositoId === depositoDaVenda ? 'venda' : 'novo') : null,
    quantidadeOriginal: l.quantidadeOriginal,
    quantidadeNova: l.quantidadeNova,
    delta: l.delta,
  }));
}

/** O que a tela escolheu e calculou, para montar o documento da venda editada. */
export interface EscolhasDaEdicao {
  readonly venda: ObjetoDeTelaV1;
  readonly calculo: ResultadoDaEdicaoV2;
  readonly itens: readonly ItemEditavelV2[];
  readonly origemId: string;
  readonly origemOriginalId: string;
  readonly nomeDaOrigem: string;
  readonly forma: string;
  readonly observacoes: string;
  readonly descontoOriginalCentavos: Centavos;
  readonly descontosDesligados: readonly string[];
  readonly depositoNovoId: string | null | undefined;
  /** A regra vigente da origem escolhida, com a versão (`null` se não há regra ou a versão não veio). */
  readonly regraDaOrigem: ReferenciaVersionadaV2 | null;
}

/**
 * O `contextoPreco` da venda editada: o gravado, com a regra da origem nova quando a origem trocou (F11-T04, AF-05).
 * Sem contexto gravado (venda antiga), nada muda: `undefined` mantém o que está no banco.
 */
function contextoDaEdicao(e: EscolhasDaEdicao): Readonly<Record<string, unknown>> | undefined {
  const gravado = e.venda['contextoPreco'] as Readonly<Record<string, unknown>> | null | undefined;
  if (!gravado || e.origemId === e.origemOriginalId) return undefined;
  return { ...gravado, regra: e.regraDaOrigem };
}

/** O documento que a tela envia para `vendas.editar` (`versaoEdicao: 2`). */
export function vendaEditadaDaTela(e: EscolhasDaEdicao): DocumentoDaVendaV1 {
  const { venda, calculo } = e;
  const natureza = naturezaDaEdicaoV1(calculo.descontoCentavos, e.descontoOriginalCentavos);
  const novoDesconto = reaisDeCentavos(calculo.descontoCentavos);
  const auditoriaAnterior = (venda['auditoriaDesconto'] as Readonly<Record<string, unknown>> | undefined) ?? null;
  const auditoriaDesconto = natureza
    ? {
        ...auditoriaAnterior,
        valorTotalDesconto: novoDesconto,
        natureza,
        foiEditadoManualmente: true,
        inputInformado: { tipo: 'val', valor: novoDesconto },
      }
    : auditoriaAnterior;
  const contextoPreco = contextoDaEdicao(e);
  return {
    versaoEdicao: 2,
    versaoEsperada: typeof venda['versao'] === 'number' && venda['versao'] > 0 ? venda['versao'] : null,
    origemAlterada: e.origemId !== e.origemOriginalId,
    ...(e.depositoNovoId !== undefined ? { depositoId: e.depositoNovoId } : {}),
    ...(contextoPreco !== undefined ? { contextoPreco } : {}),
    eventoId: e.origemId,
    eventoNome: e.nomeDaOrigem,
    origemId: e.origemId,
    origemNome: e.nomeDaOrigem,
    formaPagamento: e.forma,
    taxaPagamento: reaisDeCentavos(calculo.taxaCentavos),
    taxaPagamentoConfig: venda['taxaPagamentoConfig'] || null,
    valorLiquido: reaisDeCentavos(calculo.liquidoCentavos),
    observacoes: e.observacoes.trim(),
    desconto: novoDesconto,
    auditoriaDesconto,
    subtotal: reaisDeCentavos(calculo.subtotalCentavos),
    valorTotal: reaisDeCentavos(calculo.totalCentavos),
    subtotalCentavos: calculo.subtotalCentavos,
    descontoCentavos: calculo.descontoCentavos,
    totalCentavos: calculo.totalCentavos,
    taxaCentavos: calculo.taxaCentavos,
    comissaoCentavos: calculo.comissaoCentavos,
    liquidoCentavos: calculo.liquidoCentavos,
    ajustes: calculo.ajustes,
    comissoes: calculo.comissoes,
    descontosDesligados: e.descontosDesligados,
    itens: calculo.itens.map((calc, idx) => {
      const ui = e.itens[idx]!;
      const origKey = ORIGEM_LEGACY[calc.origemPreco];
      return {
        ...calc,
        origemPrecoV2: calc.origemPreco,
        origemPreco: origKey ? origemPrecoV1(origKey) : calc.origemPreco,
        precoUnitario: reaisDeCentavos(centavos(calc.precoUnitarioCentavos)),
        precoOriginal: reaisDeCentavos(centavos(calc.precoTabelaCentavos)),
        precoCusto: reaisDeCentavos(ui.custoUnitarioCentavos),
        subtotal: reaisDeCentavos(centavos(calc.subtotalCentavos)),
      };
    }),
  };
}
