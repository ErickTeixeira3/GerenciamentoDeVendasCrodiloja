// Em que lojas o produto aparece (F14-T06; Q-29, D-58, D-101, AF-32). O catálogo é da empresa, e cada produto diz as
// lojas em que está à venda (`Produtos.disponivelEm`): `null` = todas as lojas, a lista = só as citadas. O catálogo da
// loja (a tela de produtos, o PDV e o estoque) mostra só os produtos disponíveis nela.

/** As lojas gravadas no produto: uma lista de ids, ou `null` (todas). Um valor que não é lista vale como `null`. */
export function lojasDoProduto(valor: unknown): readonly string[] | null {
  return Array.isArray(valor) ? valor.filter((id): id is string => typeof id === 'string') : null;
}

/** O produto está à venda na loja? `null` = em todas; a lista vazia = em nenhuma. */
export const disponivelNaLoja = (disponivelEm: readonly string[] | null, lojaId: string): boolean =>
  disponivelEm === null || disponivelEm.includes(lojaId);
