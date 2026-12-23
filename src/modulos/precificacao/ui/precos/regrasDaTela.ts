// As regras de preço como a aba de origens as lê (F5-T06.a, F13-T04): as entidades não excluídas, com o nome da origem
// juntado das origens da sessão (inclusive as excluídas, como o conversor da tela fazia). As contas dos indicadores e a
// ordem da lista são as do RegrasPrecoView de antes.
import type { Origem } from '@modulos/origens/publico/dominio';
import { compararTexto } from '@plataforma/dominio/ordenacao';
import type { RegraCadastrada } from '../../dominio/regra';

export interface RegraDaTela extends RegraCadastrada {
  /** O nome da origem da regra; vazio quando a origem não está na sessão. */
  readonly nomeDaOrigem: string;
}

/** Um item com nome: origem, categoria, coleção ou produto. */
export interface ItemComNome {
  readonly id: string;
  readonly nome: string;
}

/** As regras não excluídas, na ordem lida, com o nome da origem. */
export function regrasDaTela(regras: readonly RegraCadastrada[], origens: readonly Origem[]): RegraDaTela[] {
  const nomes = new Map(origens.map((o) => [o.id, o.nome]));
  return regras.filter((r) => !r.excluido).map((r) => ({ ...r, nomeDaOrigem: nomes.get(r.origemId) ?? '' }));
}

/** Ativas primeiro, depois pelo nome da origem (pt-BR, sem caixa). */
export const regrasEmOrdem = (regras: readonly RegraDaTela[]): RegraDaTela[] =>
  [...regras].sort((a, b) => Number(b.ativo) - Number(a.ativo) || compararTexto(a.nomeDaOrigem, b.nomeDaOrigem));

/** `origens`: as ativas, que a aba lista. */
export function resumoDasRegras(regras: readonly RegraDaTela[], origens: readonly ItemComNome[]) {
  const configuradas = new Set(regras.map((r) => r.origemId));
  const somar = (precos: (r: RegraDaTela) => Readonly<Record<string, unknown>>) =>
    regras.reduce((total, r) => total + Object.keys(precos(r)).length, 0);
  return {
    configuradas,
    semRegra: origens.filter((o) => !configuradas.has(o.id)),
    ativas: regras.filter((r) => r.ativo).length,
    categorias: somar((r) => r.precosPorCategoria),
    produtos: somar((r) => r.precosPorProduto),
  };
}

/** O nome de cada item (categoria, coleção ou produto) pelo id. */
export const nomesPorId = (lista: readonly ItemComNome[]): ReadonlyMap<string, string> =>
  new Map(lista.map((o) => [o.id, o.nome]));
