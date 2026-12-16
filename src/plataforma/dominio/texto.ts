// Texto e busca (F2-T02; diagnóstico §6.2: nenhuma das 11 buscas de hoje ignora acentos).

/** Minúsculas, sem acentos e sem espaços nas pontas: "  Ação " → "acao". */
export function normalizarParaBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** O texto contém o termo, ignorando maiúsculas e acentos? Termo vazio casa com tudo. */
export function contemTermo(texto: string, termo: string): boolean {
  return normalizarParaBusca(texto).includes(normalizarParaBusca(termo));
}

/** A busca das telas de hoje: ignora maiúsculas, mas não acentos (`toLowerCase().includes(termo.trim())`). */
export function contemTermoV1(texto: string, termo: string): boolean {
  return texto.toLowerCase().includes(termo.toLowerCase().trim());
}

/** O `nomeBusca` gravado na v2 (plano §5.2): minúsculas, sem acentos, até 200 caracteres. */
export const nomeDeBusca = (nome: string): string => normalizarParaBusca(nome).slice(0, 200);

/** Já existe outro item com o mesmo nome normalizado (sem contar o próprio item em `ignorarId`)? */
export function existeNomeDuplicado(
  itens: readonly { readonly id?: string; readonly nome: string }[],
  nome: string,
  ignorarId?: string,
): boolean {
  const alvo = normalizarParaBusca(nome);
  if (!alvo) return false;
  return itens.some((i) => (ignorarId === undefined || i.id !== ignorarId) && normalizarParaBusca(i.nome) === alvo);
}
