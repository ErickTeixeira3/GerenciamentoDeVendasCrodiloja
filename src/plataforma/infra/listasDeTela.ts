// Auxiliares de lista para os adaptadores de tela dos repositórios v2 (F10-T02; sem compatibilidade com o formato v1).
export type RegistroDeTela = Readonly<Record<string, unknown>>;

/**
 * Lista entregue às telas: só os ativos, com a lista completa (excluídos inclusive) na propriedade não enumerável
 * `allWithDeleted`, usada para resolução de nomes históricos sem alterar a iteração normal da lista.
 */
export function listaComExcluidos<T extends RegistroDeTela>(completa: readonly T[]): T[] {
  const ativos = completa.filter((item) => !item['excluido']);
  Object.defineProperty(ativos, 'allWithDeleted', { value: completa, enumerable: false });
  return ativos;
}

/** Ordem por nome em pt-BR, sem diferenciar maiúsculas e acentos. */
export const compararPorNome = (a: RegistroDeTela, b: RegistroDeTela): number =>
  String(a['nome'] || '').localeCompare(String(b['nome'] || ''), 'pt-BR', { sensitivity: 'base' });
