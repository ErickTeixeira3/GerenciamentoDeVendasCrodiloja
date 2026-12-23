// Ordenação em pt-BR (F2-T02). É o `localeCompare(…, 'pt-BR', { sensitivity: 'base' })` que aparece cerca de
// 23 vezes nas telas de hoje, com um collator só.

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' });

/** Compara textos em pt-BR, ignorando maiúsculas e acentos. */
export const compararTexto = (a: string, b: string): number => collator.compare(a, b);

/** Compara por `nome`; nome ausente conta como "". */
export function compararPorNome(a: { readonly nome?: string | null }, b: { readonly nome?: string | null }): number {
  return collator.compare(a.nome ?? '', b.nome ?? '');
}

/** Cópia da lista ordenada por `nome`, sem mudar a original. */
export function ordenarPorNome<T extends { readonly nome?: string | null }>(lista: readonly T[]): T[] {
  return [...lista].sort(compararPorNome);
}

/**
 * Só os não excluídos, ordenados por `nome` (F13-T04): como as telas listam as entidades da sessão (produtos,
 * categorias, coleções e origens), no lugar das listas da tela, que já chegavam assim.
 */
export const naoExcluidosPorNome = <T extends { readonly nome?: string | null; readonly excluido: boolean }>(
  lista: readonly T[],
): T[] => lista.filter((item) => !item.excluido).sort(compararPorNome);
