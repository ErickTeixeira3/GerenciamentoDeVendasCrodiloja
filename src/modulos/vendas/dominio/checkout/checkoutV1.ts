// Motor `checkout@1` (F2-T06; plano §5.6 "Versões do motor"; PDVVEN-11 a PDVVEN-20). Reproduz o PDV de hoje
// (PDVView:233-265, 493-616), em centavos. É o único motor da F2, com composição fixa; o registro de motores
// nasce na F2-T14 e o de etapas na F7-T01 (D-73).
//
// Ordem de hoje: subtotal → promoções → desconto da forma (sobre o que sobrou das promoções) → automático =
// promoções + forma → o campo de desconto (que substitui o automático quando editado, M6) → total → comissão e taxa
// sobre o total → líquido = total − taxa.
import {
  aplicarBp,
  minimo,
  naoNegativo,
  somar,
  subtrair,
  valorDoAjuste,
  ZERO,
  type Ajuste,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import { ajusteLigado, descontoDaForma, type ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import {
  calcularPromocoesV1,
  criarEstrategiasV1,
  type Promocao,
  type PromocaoAplicada,
} from '@modulos/promocoes/publico/dominio';
import { linhaParaPromocao, subtotalDoCarrinho, type ItemDoCarrinho } from './carrinho';
import type { CampoDeDesconto } from './campoDeDesconto';

/**
 * As estratégias que o `checkout@1` conhece (lote e atingiu). O motor tem a composição congelada (D-73): recalcula as
 * vendas antigas como eram, e um tipo de promoção novo vale só no `checkout@2`, pelo registro montado (F14-T02.b).
 */
const ESTRATEGIAS_DO_CHECKOUT_V1 = criarEstrategiasV1().congelar();

export const VERSAO_CHECKOUT_V1 = 'checkout@1';

export type NaturezaDoDesconto =
  'NENHUM' | 'REGRA_ORIGEM' | 'MANUAL' | 'COMBINADO' | 'PROMOCAO_AUTOMATICA' | 'FORMA_PAGAMENTO';

export interface ContextoDoCheckout {
  readonly origemId: string | null;
  readonly regra: RegraDePreco | null;
  readonly promocoes: readonly Promocao[];
  readonly pagamentos: ConfigDePagamentos;
  readonly formaId: string;
}

/** Só a parte automática: o PDV mostra no botão "⚡ Auto" e usa para sincronizar o campo. */
export interface DescontoAutomatico {
  readonly subtotalCentavos: Centavos;
  readonly promocoesCentavos: Centavos;
  readonly promocoesAplicadas: readonly PromocaoAplicada[];
  readonly formaCentavos: Centavos;
  readonly automaticoCentavos: Centavos;
}

export interface ResultadoDoCheckoutV1 extends DescontoAutomatico {
  readonly descontoCentavos: Centavos;
  readonly totalCentavos: Centavos;
  readonly comissaoCentavos: Centavos;
  readonly taxaCentavos: Centavos;
  /** Pode ficar negativo com taxa fixa maior que o total, como hoje. */
  readonly liquidoCentavos: Centavos;
  readonly natureza: NaturezaDoDesconto;
  readonly editadoManualmente: boolean;
  /** Ajuste da forma de pagamento, quando ligado (vai para a auditoria do desconto). */
  readonly ajusteDaForma: Ajuste | null;
  /** Desconto padrão da regra, quando foi ele que o campo recebeu ("⚡ Aplicar"). */
  readonly descontoDaRegra: { readonly regraId: string; readonly ajuste: Ajuste } | null;
  readonly taxaDaForma: Ajuste | null;
}

export function calcularDescontoAutomaticoV1(
  itens: readonly ItemDoCarrinho[],
  contexto: ContextoDoCheckout,
): DescontoAutomatico {
  const subtotalCentavos = subtotalDoCarrinho(itens);
  const promo = calcularPromocoesV1(
    itens.map(linhaParaPromocao),
    contexto.promocoes,
    contexto.origemId,
    ESTRATEGIAS_DO_CHECKOUT_V1,
  );
  const restante = naoNegativo(subtrair(subtotalCentavos, promo.totalCentavos));
  const formaCentavos = descontoDaForma(contexto.pagamentos, contexto.formaId, restante);
  return {
    subtotalCentavos,
    promocoesCentavos: promo.totalCentavos,
    promocoesAplicadas: promo.aplicadas,
    formaCentavos,
    automaticoCentavos: somar(promo.totalCentavos, formaCentavos),
  };
}

/** Valor do campo de desconto: % do subtotal ou R$, nunca acima do subtotal. */
export const descontoDoCampo = (subtotal: Centavos, entrada: Ajuste): Centavos =>
  minimo(subtotal, entrada.modo === 'percentual' ? aplicarBp(subtotal, entrada.bp) : entrada.centavos);

/** Natureza do desconto para a auditoria, na precedência de hoje. */
export function naturezaDoDescontoV1(
  descontoCentavos: Centavos,
  campo: CampoDeDesconto,
  auto: Pick<DescontoAutomatico, 'promocoesCentavos' | 'formaCentavos'>,
): NaturezaDoDesconto {
  if (descontoCentavos <= 0) return 'NENHUM';
  if (campo.modo === 'REGRA_ORIGEM') return 'REGRA_ORIGEM';
  if (campo.editado || campo.modo === 'MANUAL') return 'MANUAL';
  const promo = auto.promocoesCentavos > 0;
  const forma = auto.formaCentavos > 0;
  if (promo && forma) return 'COMBINADO';
  if (promo) return 'PROMOCAO_AUTOMATICA';
  if (forma) return 'FORMA_PAGAMENTO';
  return 'MANUAL';
}

export function calcularCheckoutV1(
  itens: readonly ItemDoCarrinho[],
  contexto: ContextoDoCheckout,
  campo: CampoDeDesconto,
): ResultadoDoCheckoutV1 {
  const auto = calcularDescontoAutomaticoV1(itens, contexto);
  const descontoCentavos = descontoDoCampo(auto.subtotalCentavos, campo.entrada);
  const totalCentavos = naoNegativo(subtrair(auto.subtotalCentavos, descontoCentavos));
  const comissao = contexto.regra?.comissao ?? null;
  const taxaDaForma = ajusteLigado(contexto.pagamentos, contexto.formaId, 'taxa');
  const taxaCentavos = taxaDaForma ? valorDoAjuste(totalCentavos, taxaDaForma) : ZERO;
  const regra = contexto.regra;
  return {
    ...auto,
    descontoCentavos,
    totalCentavos,
    comissaoCentavos: comissao ? valorDoAjuste(totalCentavos, comissao) : ZERO,
    taxaCentavos,
    liquidoCentavos: subtrair(totalCentavos, taxaCentavos),
    natureza: naturezaDoDescontoV1(descontoCentavos, campo, auto),
    editadoManualmente: campo.editado || campo.modo === 'MANUAL',
    ajusteDaForma: ajusteLigado(contexto.pagamentos, contexto.formaId, 'desconto'),
    descontoDaRegra:
      campo.modo === 'REGRA_ORIGEM' && regra?.descontoPadrao
        ? { regraId: regra.id, ajuste: regra.descontoPadrao }
        : null,
    taxaDaForma,
  };
}

export interface DepositoResumido {
  readonly id: string;
  readonly nome: string;
}

/**
 * Depósito gravado na venda: o da origem, senão o padrão, senão nenhum. O nome segue o depósito encontrado;
 * como hoje, se o depósito da origem não existir mais, a venda grava o id dele com o nome do padrão.
 */
export function depositoDaVendaV1(
  depositoIdDaOrigem: string | null,
  depositos: readonly DepositoResumido[],
  padrao: DepositoResumido | null,
): { depositoId: string | null; depositoNome: string | null } {
  const daOrigem = depositoIdDaOrigem ? (depositos.find((d) => d.id === depositoIdDaOrigem) ?? null) : null;
  return {
    depositoId: depositoIdDaOrigem || padrao?.id || null,
    depositoNome: daOrigem?.nome || padrao?.nome || null,
  };
}
