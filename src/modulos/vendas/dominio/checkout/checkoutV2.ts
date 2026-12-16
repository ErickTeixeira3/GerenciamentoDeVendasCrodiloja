// Motor `checkout@2` (F7-T01; D-09 a D-12, D-31, D-73; M6 e M17 corrigidos; plano §5.6).
//
// Ordem da cascata (D-31):
// 1. Preço unitário pela cadeia produto → coleção → categoria → tabela.
// 2. Promoções por `ordem`, cada uma sobre o saldo restante dos seus itens-alvo (M17 corrigido) e alocada pelo maior resto.
// 3. Desconto padrão da regra da origem (automático, D-10), sobre o que sobrou.
// 4. Desconto da forma de pagamento, sobre o que sobrou.
// 5. Desconto manual em R$ ou %, somando aos anteriores (D-09, M6 corrigido), sobre o que sobrou.
// 6. Total = subtotal − descontos (nunca negativo); taxa e comissões sobre o total; líquido = total − taxa.
import { ajusteLigado, taxaDaForma } from '@modulos/pagamentos/publico/dominio';
import type { PrecoResolvido } from '@modulos/precificacao/publico/dominio';
import {
  naoNegativo,
  somar,
  subtrair,
  valorDoAjuste,
  ZERO,
  type Ajuste,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import type { Registro } from '@plataforma/registros/registro';
import { subtotalDoItem, type ItemDoCarrinho } from './carrinho';
import {
  ETAPAS_CHECKOUT_V2,
  estadoInicialDaCascata,
  type AjusteCalculadoV2,
  type EntradaDoCheckoutV2,
  type EstadoDaCascata,
  type EtapaDoCheckout,
} from './etapas';

export const VERSAO_CHECKOUT_V2 = 'checkout@2';

export interface ItemCalculadoV2 {
  readonly produtoId: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly preco: PrecoResolvido;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly subtotalCentavos: Centavos;
  readonly descontoAlocadoCentavos: Centavos;
  readonly totalCentavos: Centavos;
}

export interface ComissaoCalculadaV2 {
  readonly tipo: 'origem';
  readonly refId: string | null;
  readonly beneficiarioUid: null;
  readonly config: Ajuste;
  readonly baseCentavos: Centavos;
  readonly valorCentavos: Centavos;
}

export interface ResultadoDoCheckoutV2 {
  readonly versaoMotor: typeof VERSAO_CHECKOUT_V2;
  readonly itens: readonly ItemCalculadoV2[];
  readonly ajustes: readonly AjusteCalculadoV2[];
  readonly subtotalCentavos: Centavos;
  readonly descontoCentavos: Centavos;
  readonly totalCentavos: Centavos;
  readonly taxaDaForma: Ajuste | null;
  readonly taxaCentavos: Centavos;
  readonly comissoes: readonly ComissaoCalculadaV2[];
  readonly comissaoCentavos: Centavos;
  readonly liquidoCentavos: Centavos;
}

/** Executa as etapas em ordem crescente de `ordem` (desempate por `id`). */
export function executarCascata(
  itens: readonly ItemDoCarrinho[],
  entrada: EntradaDoCheckoutV2,
  etapas: Registro<EtapaDoCheckout> = ETAPAS_CHECKOUT_V2,
): EstadoDaCascata {
  const ordenadas = etapas
    .entradas()
    .map(([, etapa]) => etapa)
    .sort((a, b) => (a.ordem !== b.ordem ? a.ordem - b.ordem : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let estado = estadoInicialDaCascata(itens);
  for (const etapa of ordenadas) estado = etapa.executar(estado, entrada);
  return estado;
}

/** Calcula o checkout v2 completo a partir dos itens e do contexto da cascata. */
export function calcularCheckoutV2(
  itens: readonly ItemDoCarrinho[],
  entrada: EntradaDoCheckoutV2,
  etapas: Registro<EtapaDoCheckout> = ETAPAS_CHECKOUT_V2,
): ResultadoDoCheckoutV2 {
  const cascata = executarCascata(itens, entrada, etapas);
  const itensCalculados: ItemCalculadoV2[] = itens.map((item, i) => {
    const subtotalCentavos = subtotalDoItem(item);
    const descontoAlocadoCentavos = cascata.alocadoPorItem[i] ?? ZERO;
    const totalCentavos = naoNegativo(subtrair(subtotalCentavos, descontoAlocadoCentavos));
    return {
      produtoId: item.produtoId,
      nome: item.nome,
      quantidade: item.quantidade,
      preco: item.preco,
      categoriaId: item.categoriaId,
      colecaoId: item.colecaoId,
      subtotalCentavos,
      descontoAlocadoCentavos,
      totalCentavos,
    };
  });
  const subtotalCentavos = somar(...itensCalculados.map((i) => i.subtotalCentavos));
  const descontoCentavos = somar(...itensCalculados.map((i) => i.descontoAlocadoCentavos));
  const totalCentavos = naoNegativo(subtrair(subtotalCentavos, descontoCentavos));

  const { pagamentos, formaId, regra } = entrada.contexto;
  const taxaDaFormaConfig = ajusteLigado(pagamentos, formaId, 'taxa');
  const taxaCentavos = taxaDaForma(pagamentos, formaId, totalCentavos);
  const liquidoCentavos = subtrair(totalCentavos, taxaCentavos);

  const comissaoConfig = regra?.comissao ?? null;
  const comissaoCentavos = comissaoConfig ? valorDoAjuste(totalCentavos, comissaoConfig) : ZERO;
  const comissoes: ComissaoCalculadaV2[] =
    regra && comissaoConfig
      ? [
          {
            tipo: 'origem',
            refId: regra.id,
            beneficiarioUid: null,
            config: comissaoConfig,
            baseCentavos: totalCentavos,
            valorCentavos: comissaoCentavos,
          },
        ]
      : [];

  return {
    versaoMotor: VERSAO_CHECKOUT_V2,
    itens: itensCalculados,
    ajustes: cascata.ajustes,
    subtotalCentavos,
    descontoCentavos,
    totalCentavos,
    taxaDaForma: taxaDaFormaConfig,
    taxaCentavos,
    comissoes,
    comissaoCentavos,
    liquidoCentavos,
  };
}
