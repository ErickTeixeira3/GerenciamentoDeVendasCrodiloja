// Cópia sem mudança dos cálculos do PDV de hoje (src/components/PDV/PDVView.jsx, commit e287f53): linhas 233-265
// (promoções, desconto da forma e automático), 493-507 (subtotal, desconto do campo e total) e 520-615 (comissão,
// taxa, natureza, auditoria e payload da venda). Só a moldura é nova: as variáveis do componente viram parâmetros,
// o `useMemo` vira chamada direta e as refs viram objetos `{ current }`. Referência do diferencial da F2-T09. Não editar.
import { calculateCartPromotions } from './promocoes.js';

export function checkoutReferenciaV1({
  cart, promotions, currentEvent, categories = [], products = [], paymentDiscounts, paymentMethod,
  discount, discountType, currentPriceRule, isManuallyEdited, discountOriginMode,
}) {
  const useMemo = (f) => f();
  const isManuallyEditedRef = { current: isManuallyEdited };
  const discountOriginModeRef = { current: discountOriginMode };
  const defaultDeposit = null;
  const currentEventDeposit = null;
  const notes = '';
  const user = null;

  // Cálculo automático das promoções ativas no carrinho
  const promoCalculation = useMemo(() => {
    return calculateCartPromotions(
      cart,
      promotions,
      currentEvent?.id,
      categories,
      products
    );
  }, [cart, promotions, currentEvent?.id, categories, products]);

  const promoDiscountAmount = promoCalculation.totalDiscount;

  // Cálculo automático do desconto por forma de pagamento (formato novo ou antigo); o rótulo do resumo lê a mesma configuração (M5)
  const paymentDiscountConfig = paymentDiscounts?.[paymentMethod]?.desconto || paymentDiscounts?.[paymentMethod];
  const paymentDiscountAmount = useMemo(() => {
    const config = paymentDiscountConfig;
    if (!config || !config.ativo || !config.valor || config.valor <= 0) {
      return 0;
    }

    const cartSubtotal = cart.reduce((acc, it) => acc + (it.subtotal || 0), 0);
    const subtotalAfterPromo = Math.max(0, cartSubtotal - promoDiscountAmount);

    if (config.tipo === 'pct') {
      return Math.round((subtotalAfterPromo * (config.valor / 100)) * 100) / 100;
    }
    return Math.min(subtotalAfterPromo, config.valor);
  }, [paymentDiscountConfig, cart, promoDiscountAmount]);

  const totalAutoDiscount = useMemo(() => {
    return Math.round((promoDiscountAmount + paymentDiscountAmount) * 100) / 100;
  }, [promoDiscountAmount, paymentDiscountAmount]);

  // Cálculos financeiros
  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cart]);

  const discountValue = useMemo(() => {
    const num = Number(discount) || 0;
    if (discountType === 'pct') {
      return Math.min(subtotal, (subtotal * num) / 100);
    }
    return Math.min(subtotal, num);
  }, [subtotal, discount, discountType]);

  const totalFinal = Math.max(0, subtotal - discountValue);
  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantidade, 0);

      // Calcular comissão se a regra de preço estipular
      let comissaoCalculada = 0;
      if (currentPriceRule?.comissaoPadrao?.valor > 0) {
        if (currentPriceRule.comissaoPadrao.tipo === 'pct') {
          comissaoCalculada = Number(((totalFinal * currentPriceRule.comissaoPadrao.valor) / 100).toFixed(2));
        } else {
          comissaoCalculada = Number(currentPriceRule.comissaoPadrao.valor.toFixed(2));
        }
      }

      // Calcular taxa da operadora de pagamento (se configurada)
      const payRaw = paymentDiscounts?.[paymentMethod];
      const taxaConf = payRaw?.taxa;
      let taxaCalculada = 0;
      if (taxaConf?.ativo && taxaConf.valor > 0) {
        if (taxaConf.tipo === 'pct') {
          taxaCalculada = Number(((totalFinal * taxaConf.valor) / 100).toFixed(2));
        } else {
          taxaCalculada = Number(taxaConf.valor.toFixed(2));
        }
      }

      // Determinar a natureza/origem exata do desconto aplicado para auditoria
      const finalDiscVal = Number(discountValue.toFixed(2));
      const payDescConf = payRaw?.desconto || payRaw;
      let naturezaDesconto = 'NENHUM';
      if (finalDiscVal > 0) {
        if (discountOriginModeRef.current === 'REGRA_ORIGEM') {
          naturezaDesconto = 'REGRA_ORIGEM';
        } else if (isManuallyEditedRef.current || discountOriginModeRef.current === 'MANUAL') {
          naturezaDesconto = 'MANUAL';
        } else if (promoDiscountAmount > 0 && paymentDiscountAmount > 0) {
          naturezaDesconto = 'COMBINADO';
        } else if (promoDiscountAmount > 0) {
          naturezaDesconto = 'PROMOCAO_AUTOMATICA';
        } else if (paymentDiscountAmount > 0) {
          naturezaDesconto = 'FORMA_PAGAMENTO';
        } else {
          naturezaDesconto = 'MANUAL';
        }
      }

      const auditoriaDesconto = {
        valorTotalDesconto: finalDiscVal,
        natureza: naturezaDesconto,
        foiEditadoManualmente: Boolean(isManuallyEditedRef.current || discountOriginModeRef.current === 'MANUAL'),
        valorCalculadoAutomatico: Number(totalAutoDiscount.toFixed(2)),
        inputInformado: {
          tipo: discountType,
          valor: Number(discount) || 0
        },
        promocoesAplicadas: (promoCalculation.appliedPromotions || []).map((p) => ({
          id: p.id,
          nome: p.nome,
          desconto: p.discount,
          qtdItens: p.matchingQty
        })),
        descontoFormaPagamento: payDescConf?.ativo && payDescConf.valor > 0
          ? {
              forma: paymentMethod,
              tipo: payDescConf.tipo,
              valorConfigurado: payDescConf.valor,
              descontoCalculado: paymentDiscountAmount
            }
          : null,
        descontoRegraOrigem: discountOriginModeRef.current === 'REGRA_ORIGEM' && currentPriceRule?.descontoPadrao
          ? {
              regraId: currentPriceRule.id,
              origemNome: currentPriceRule.origemNome || currentEvent.nome,
              tipo: currentPriceRule.descontoPadrao.tipo,
              valorConfigurado: currentPriceRule.descontoPadrao.valor
            }
          : null
      };

      const salePayload = {
        eventoId: currentEvent.id,
        eventoNome: currentEvent.nome,
        origemId: currentEvent.id,
        origemNome: currentEvent.nome,
        depositoId: currentEvent?.depositoId || defaultDeposit?.id || null,
        depositoNome: currentEventDeposit?.nome || defaultDeposit?.nome || null,
        regraPrecoId: currentPriceRule?.id || null,
        comissao: comissaoCalculada,
        taxaPagamento: taxaCalculada,
        taxaPagamentoConfig: taxaConf?.ativo && taxaConf.valor > 0 ? { tipo: taxaConf.tipo, valor: taxaConf.valor } : null,
        valorLiquido: Number((totalFinal - taxaCalculada).toFixed(2)),
        itens: cart,
        subtotal: Number(subtotal.toFixed(2)),
        desconto: finalDiscVal,
        auditoriaDesconto,
        valorTotal: Number(totalFinal.toFixed(2)),
        formaPagamento: paymentMethod,
        observacoes: notes || "",
        criadoPor: user?.email || "sistema"
      };

  return {
    promoCalculation, promoDiscountAmount, paymentDiscountAmount, totalAutoDiscount, subtotal, discountValue,
    totalFinal, comissaoCalculada, taxaCalculada, naturezaDesconto, auditoriaDesconto, salePayload,
  };
}
