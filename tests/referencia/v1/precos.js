// Cópia sem mudança de `getEffectiveProductPriceDetails` (src/services/firestoreService.js:1066-1137, commit 1be658c),
// referência dos testes diferenciais da F2 (plano §5.6, F2-T09). Não editar: a lógica tem de ficar igual à de hoje.
/* eslint-disable */
export function getEffectiveProductPriceDetails(product, priceRule) {
  if (!product) {
    return {
      precoEfetivo: 0,
      precoOriginal: 0,
      origemPreco: "TABELA_PADRAO",
      regraPrecoId: null,
      regraPrecoNome: null
    };
  }
  const basePrice = typeof product.preco === 'number' ? product.preco : (Number(product.preco) || 0);
  if (!priceRule || priceRule.ativo === false) {
    return {
      precoEfetivo: basePrice,
      precoOriginal: basePrice,
      origemPreco: "TABELA_PADRAO",
      regraPrecoId: null,
      regraPrecoNome: null
    };
  }

  // 1. Prioridade Máxima: Preço específico configurado para este produto
  if (priceRule.precosPorProduto && priceRule.precosPorProduto[product.id] !== undefined) {
    const custom = Number(priceRule.precosPorProduto[product.id]);
    if (!isNaN(custom) && custom >= 0) {
      return {
        precoEfetivo: custom,
        precoOriginal: basePrice,
        origemPreco: "REGRA_ORIGEM_PRODUTO",
        regraPrecoId: priceRule.id || null,
        regraPrecoNome: priceRule.origemNome || null
      };
    }
  }

  // 2. Segunda Prioridade: Preço padrão configurado para a coleção do produto
  if (product.colecaoId && priceRule.precosPorColecao && priceRule.precosPorColecao[product.colecaoId] !== undefined) {
    const custom = Number(priceRule.precosPorColecao[product.colecaoId]);
    if (!isNaN(custom) && custom >= 0) {
      return {
        precoEfetivo: custom,
        precoOriginal: basePrice,
        origemPreco: "REGRA_ORIGEM_COLECAO",
        regraPrecoId: priceRule.id || null,
        regraPrecoNome: priceRule.origemNome || null
      };
    }
  }

  // 3. Terceira Prioridade: Preço padrão configurado para a categoria do produto
  if (product.categoriaId && priceRule.precosPorCategoria && priceRule.precosPorCategoria[product.categoriaId] !== undefined) {
    const custom = Number(priceRule.precosPorCategoria[product.categoriaId]);
    if (!isNaN(custom) && custom >= 0) {
      return {
        precoEfetivo: custom,
        precoOriginal: basePrice,
        origemPreco: "REGRA_ORIGEM_CATEGORIA",
        regraPrecoId: priceRule.id || null,
        regraPrecoNome: priceRule.origemNome || null
      };
    }
  }

  // Se nenhuma regra se aplicar, retorna o preço original de venda do produto
  return {
    precoEfetivo: basePrice,
    precoOriginal: basePrice,
    origemPreco: "TABELA_PADRAO",
    regraPrecoId: null,
    regraPrecoNome: null
  };
}
