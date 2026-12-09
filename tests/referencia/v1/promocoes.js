// Cópia sem mudança de `calculateCartPromotions` (src/services/firestoreService.js:1275-1355, commit 1be658c),
// referência dos testes diferenciais da F2 (plano §5.6, F2-T09). Não editar.
export function calculateCartPromotions(cart = [], promotions = [], currentEventId = '', categories = [], products = []) {
  if (!cart || cart.length === 0 || !promotions || promotions.length === 0) {
    return { totalDiscount: 0, appliedPromotions: [] };
  }

  const activePromos = promotions.filter(p => p.ativo !== false);
  let totalDiscount = 0;
  const appliedPromotions = [];

  activePromos.forEach(promo => {
    // Verifica se a promoção é restrita a origens específicas
    if (promo.origemIds && promo.origemIds.length > 0 && !promo.origemIds.includes('todas')) {
      if (!currentEventId || !promo.origemIds.includes(currentEventId)) {
        return;
      }
    }

    const tipoAlvo = promo.tipoAlvo || 'categoria'; // 'categoria', 'colecao', 'produto', 'geral'
    const alvoIds = Array.isArray(promo.alvoIds) ? promo.alvoIds : [];
    const minQty = Math.max(1, Number(promo.quantidadeMinima) || 1);
    const modo = promo.modoAplicacao || 'lote'; // 'lote' (a cada X) ou 'atingiu' (a partir de X)
    const tipoDesc = promo.tipoDesconto || 'val'; // 'val' ou 'pct'
    const valorDesc = Number(promo.valorDesconto) || 0;

    if (valorDesc <= 0) return;

    // Filtra itens do carrinho aplicáveis
    let matchingItems = [];
    if (tipoAlvo === 'geral') {
      matchingItems = cart;
    } else if (tipoAlvo === 'categoria') {
      matchingItems = cart.filter(it => alvoIds.includes(it.categoriaId));
    } else if (tipoAlvo === 'colecao') {
      matchingItems = cart.filter(it => alvoIds.includes(it.colecaoId));
    } else if (tipoAlvo === 'produto') {
      matchingItems = cart.filter(it => alvoIds.includes(it.produtoId));
    }

    const totalQty = matchingItems.reduce((acc, it) => acc + (Number(it.quantidade) || 0), 0);
    const matchingSubtotal = matchingItems.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);

    if (totalQty < minQty) return;

    let discount = 0;
    let multiplier = 1;

    if (modo === 'lote') {
      multiplier = Math.floor(totalQty / minQty);
      if (multiplier <= 0) return;

      if (tipoDesc === 'val') {
        discount = multiplier * valorDesc;
      } else {
        const fraction = (minQty * multiplier) / totalQty;
        discount = (matchingSubtotal * fraction) * (valorDesc / 100);
      }
    } else {
      if (tipoDesc === 'val') {
        discount = valorDesc;
      } else {
        discount = matchingSubtotal * (valorDesc / 100);
      }
    }

    discount = Math.min(matchingSubtotal, discount);
    discount = Math.round(discount * 100) / 100;

    if (discount > 0) {
      totalDiscount += discount;
      appliedPromotions.push({
        id: promo.id,
        nome: promo.nome,
        discount,
        matchingQty: totalQty,
        multiplier
      });
    }
  });

  return { totalDiscount: Math.round(totalDiscount * 100) / 100, appliedPromotions };
}
