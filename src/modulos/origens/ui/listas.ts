// As listas que o modal de origens recebe (F5-T07, F13-T04), já com os campos que ele usa: as origens ativas (as
// entidades, pelo `origensEmOrdem` do domínio) e os depósitos ativos (as entidades do estoque, pelo `depositosEmOrdem`).

export interface OrigemDaLista {
  readonly id: string;
  readonly nome: string;
  /** `null` = o depósito padrão no momento da venda. */
  readonly depositoId: string | null;
}

export interface DepositoDaLista {
  readonly id: string;
  readonly nome: string;
  readonly padrao: boolean;
}

/** A-Z como hoje: `localeCompare` pt-BR, sem diferenciar maiúsculas e acentos. */
export const emOrdemDeNome = <T extends { readonly nome: string }>(lista: readonly T[]): T[] =>
  [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
