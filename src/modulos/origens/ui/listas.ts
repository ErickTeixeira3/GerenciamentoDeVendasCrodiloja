// As listas que o modal de origens recebe (F5-T07), já com os campos que ele usa. As stores da sessão guardam as
// coleções no formato das telas antigas (`ListaDeTelaV1`) até a F6-T02 (D-82); estas funções as leem.
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';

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

const texto = (valor: unknown): string => (typeof valor === 'string' ? valor : '');

export const origensDaTelaV1 = (lista: ListaDeTelaV1): OrigemDaLista[] =>
  lista.map((o) => ({ id: o.id, nome: texto(o['nome']), depositoId: texto(o['depositoId']) || null }));

export const depositosDaTelaV1 = (lista: ListaDeTelaV1): DepositoDaLista[] =>
  lista.map((d) => ({ id: d.id, nome: texto(d['nome']), padrao: Boolean(d['padrao']) }));

/** A-Z como hoje: `localeCompare` pt-BR, sem diferenciar maiúsculas e acentos. */
export const emOrdemDeNome = <T extends { readonly nome: string }>(lista: readonly T[]): T[] =>
  [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
