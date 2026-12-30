// As conversões puras da edição de venda na tela (F5-T04.b, F7-T04, F11-T04): o desconto que o campo mostra, os ajustes
// gravados, a prévia do estoque com a conta da gravação e a edição que vai para `vendas.editar`. Desde a F13-T06
// (AF-25), sobre a `VendaListada`, e a edição é a `EdicaoDaVendaV2` (o cálculo em centavos), sem o documento no
// formato da tela de hoje (reais, `auditoriaDesconto`, `eventoId`).
import type { RegistrosDaBaixa } from '@modulos/estoque/publico/dominio';
import { centavos, reaisDeCentavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import type { EdicaoDaVendaV2 } from '../../../aplicacao/vendasV2';
import type { ItemEditavelV2, ResultadoDaEdicaoV2 } from '../../../dominio/edicao/edicaoV2';
import { estoqueAplicadoDaVendaV2, previaDaEdicaoV2 } from '../../../dominio/estoqueDaVendaV2';
import type { VendaListada } from '../../../dominio/historicoV2';
import type {
  AjusteDaVendaV2,
  ComissaoDaVendaV2,
  ContextoPrecoV2,
  EstoqueAplicadoV2,
  ReferenciaVersionadaV2,
} from '../../../dominio/vendaV2';

export const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');
const inteiro = (valor: unknown): number => Math.round(Number(valor) || 0);

/** Os ajustes gravados na venda, para o modo legado preservá-los (F11-T04, AF-04). */
export const ajustesGravados = (venda: VendaListada): AjusteDaVendaV2[] =>
  venda.ajustes.map((a) => ({
    chave: texto(a.chave),
    tipo: texto(a.tipo),
    refId: typeof a.refId === 'string' ? a.refId : null,
    nome: texto(a.nome),
    config: a.config ?? null,
    baseCentavos: inteiro(a.baseCentavos),
    valorCentavos: inteiro(a.valorCentavos),
    automatico: a.automatico === true,
  }));

/** As comissões gravadas na venda, para o modo legado preservá-las com o valor (F15-T05.b, AF-60). */
export const comissoesGravadas = (venda: VendaListada): ComissaoDaVendaV2[] =>
  venda.comissoes.map((c) => ({
    ...c,
    baseCentavos: inteiro(c.baseCentavos),
    valorCentavos: inteiro(c.valorCentavos),
  }));

/**
 * O valor, em reais, com que o campo de desconto abre: o do desconto manual da venda (F11-T04, AF-05). Antes, sem
 * desconto manual em valor, abria com o desconto total, que inclui os automáticos.
 */
export function descontoInicialDoCampo(venda: VendaListada, manual: Ajuste | null): number {
  if (manual?.modo === 'valor') return reaisDeCentavos(manual.centavos);
  const gravado = venda.ajustes.find((a) => a.tipo === 'MANUAL');
  return gravado ? reaisDeCentavos(centavos(inteiro(gravado.valorCentavos))) : 0;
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

/** O que a venda gravada baixou (`estoqueAplicado`). */
const estoqueGravado = (venda: VendaListada): EstoqueAplicadoV2[] =>
  venda.estoqueAplicado.map((e) => ({
    varianteId: texto(e.varianteId),
    depositoId: texto(e.depositoId),
    loteId: typeof e.loteId === 'string' ? e.loteId : null,
    quantidade: inteiro(e.quantidade),
  }));

/**
 * A prévia do estoque com a mesma conta da gravação (VENEDI-09; F11-T04, AF-05): o `estoqueAplicado` gravado contra o
 * das linhas editadas no depósito de destino (o da nova origem, se ela trocou; senão, o da venda).
 */
export function previaDaTela(
  venda: VendaListada,
  itens: readonly ItemEditavelV2[],
  depositoNovoId: string | null | undefined,
  /** Os tipos de produto e as políticas de lote montados na raiz de composição (F14-T02.b), como na gravação. */
  baixa: RegistrosDaBaixa,
): LinhaDaPreviaDaTela[] {
  const depositoDaVenda = venda.depositoId;
  const destino = depositoNovoId || depositoDaVenda;
  const linhas = previaDaEdicaoV2(estoqueGravado(venda), estoqueAplicadoDaVendaV2(itens, destino, new Map(), baixa));
  const nomes = new Map<string, string>();
  for (const i of venda.itens) nomes.set(i.varianteId || i.produtoId, i.nome);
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

/** O que a tela escolheu e calculou, para montar a edição da venda. */
export interface EscolhasDaEdicao {
  readonly venda: VendaListada;
  readonly calculo: ResultadoDaEdicaoV2;
  readonly origemId: string;
  readonly origemOriginalId: string;
  readonly nomeDaOrigem: string;
  readonly forma: string;
  readonly observacoes: string;
  readonly descontosDesligados: readonly string[];
  readonly depositoNovoId: string | null | undefined;
  /** A regra vigente da origem escolhida, com a versão (`null` se não há regra ou a versão não veio). */
  readonly regraDaOrigem: ReferenciaVersionadaV2 | null;
}

/**
 * O `contextoPreco` da venda editada: o gravado, com a regra da origem nova quando a origem trocou (F11-T04, AF-05).
 * Sem contexto gravado (venda antiga), nada muda: `undefined` mantém o que está no banco.
 */
function contextoDaEdicao(e: EscolhasDaEdicao): ContextoPrecoV2 | undefined {
  const gravado = e.venda.contextoPreco;
  if (!gravado || e.origemId === e.origemOriginalId) return undefined;
  return { ...gravado, regra: e.regraDaOrigem };
}

/** A edição que a tela envia para `vendas.editar` (F13-T06; antes, o documento com `versaoEdicao: 2`). */
export function edicaoDaTela(e: EscolhasDaEdicao): EdicaoDaVendaV2 {
  const { venda, calculo } = e;
  const contextoPreco = contextoDaEdicao(e);
  return {
    versaoEsperada: venda.versao > 0 ? venda.versao : null,
    origemId: e.origemId,
    origemNome: e.nomeDaOrigem,
    origemAlterada: e.origemId !== e.origemOriginalId,
    ...(e.depositoNovoId !== undefined ? { depositoId: e.depositoNovoId } : {}),
    formaPagamento: e.forma,
    observacoes: e.observacoes.trim(),
    descontosDesligados: e.descontosDesligados,
    ...(contextoPreco !== undefined ? { contextoPreco } : {}),
    calculo: {
      itens: calculo.itens,
      ajustes: calculo.ajustes,
      comissoes: calculo.comissoes,
      subtotalCentavos: calculo.subtotalCentavos,
      descontoCentavos: calculo.descontoCentavos,
      totalCentavos: calculo.totalCentavos,
      taxaCentavos: calculo.taxaCentavos,
      comissaoCentavos: calculo.comissaoCentavos,
      liquidoCentavos: calculo.liquidoCentavos,
    },
  };
}
