// Cópia sem mudança de `getProductStock` (src/services/firestoreService.js:944-975, commit 1be658c),
// referência dos testes diferenciais da F2 (F2-T07, F2-T09). Não editar.
export function getProductStock(product, depositoId, defaultDepositId = null) {
  if (!product) return 0;
  const estoquePorDep = product.estoquePorDeposito || {};
  const depKeys = Object.keys(estoquePorDep);

  // Se o seletor for "all" ou sem depósito específico:
  if (!depositoId || depositoId === 'all') {
    if (depKeys.length > 0) {
      // Soma de todos os depósitos
      return depKeys.reduce((acc, k) => acc + (Number(estoquePorDep[k]) || 0), 0);
    }
    // Fallback para estoque legado se estoquePorDeposito ainda estiver vazio
    return typeof product.estoque === 'number' ? product.estoque : (Number(product.estoque) || 0);
  }

  // Se houver registro explícito para o depósito:
  if (estoquePorDep[depositoId] !== undefined) {
    return Number(estoquePorDep[depositoId]) || 0;
  }

  // Se for o depósito padrão e não houver map explícito para ele:
  if (defaultDepositId && depositoId === defaultDepositId) {
    const outrosDepTotal = Object.entries(estoquePorDep)
      .filter(([k]) => k !== defaultDepositId)
      .reduce((acc, [_, v]) => acc + (Number(v) || 0), 0);
    const legado = typeof product.estoque === 'number' ? product.estoque : (Number(product.estoque) || 0);
    return Math.max(0, legado - outrosDepTotal);
  }

  return 0;
}
