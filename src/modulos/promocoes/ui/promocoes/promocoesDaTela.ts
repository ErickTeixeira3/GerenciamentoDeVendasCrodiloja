// As promoções como a aba as lê (F5-T06.c, F13-T04): as entidades não excluídas, as ativas primeiro e depois por nome
// (a ordem do conversor da tela de antes). As contas dos indicadores e os nomes dos alvos são os do RegrasPrecoView de
// antes.
import { compararTexto } from '@plataforma/dominio/ordenacao';
import type { PromocaoCadastrada } from '../../dominio/promocao';

/** Um item com nome: origem, categoria, coleção ou produto. */
export interface ItemComNome {
  readonly id: string;
  readonly nome: string;
}

/** As não excluídas, as ativas primeiro e depois por nome (pt-BR, sem caixa). */
export const promocoesEmOrdem = (promocoes: readonly PromocaoCadastrada[]): PromocaoCadastrada[] =>
  promocoes
    .filter((p) => !p.excluido)
    .sort((a, b) => (a.ativo === b.ativo ? compararTexto(a.nome, b.nome) : a.ativo ? -1 : 1));

/** Vale em todas as origens: sem lista (`null`) ou com a lista vazia. */
export const emTodasAsOrigens = (promocao: PromocaoCadastrada): boolean =>
  promocao.origemIds === null || promocao.origemIds.length === 0;

export const quantasOrigens = (promocao: PromocaoCadastrada) => promocao.origemIds?.length ?? 0;

export function resumoDasPromocoes(promocoes: readonly PromocaoCadastrada[]) {
  const doAlvo = (tipo: string) => promocoes.filter((p) => p.tipoAlvo === tipo).length;
  return {
    ativas: promocoes.filter((p) => p.ativo).length,
    categoria: doAlvo('categoria'),
    colecao: doAlvo('colecao'),
    produto: doAlvo('produto'),
  };
}

export interface ListasDosAlvos {
  readonly categorias: readonly ItemComNome[];
  readonly colecoes: readonly ItemComNome[];
  readonly produtos: readonly ItemComNome[];
}

const LISTA_DO_ALVO: Readonly<Record<string, keyof ListasDosAlvos>> = {
  categoria: 'categorias',
  colecao: 'colecoes',
  produto: 'produtos',
};

/** A lista de onde vêm os alvos de um tipo (vazia para "Todo o Carrinho"). */
export const opcoesDoAlvo = (tipoAlvo: string, listas: ListasDosAlvos): readonly ItemComNome[] => {
  const chave = LISTA_DO_ALVO[tipoAlvo];
  return chave ? listas[chave] : [];
};

/** Os nomes dos alvos da promoção que ainda existem. */
export function nomesDosAlvos(promocao: PromocaoCadastrada, listas: ListasDosAlvos): string[] {
  const nomes = new Map(opcoesDoAlvo(promocao.tipoAlvo, listas).map((o) => [o.id, o.nome]));
  return promocao.alvoIds.map((id) => nomes.get(id)).filter((nome): nome is string => Boolean(nome));
}
