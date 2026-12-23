// O produto como as telas de produtos e de estoque o mostram (F5-T05, F13-T02): a entidade do catálogo, em centavos,
// com o saldo dos depósitos da loja juntado (`SaldosDoCatalogo`, que o estoque entrega pelo `app/`; D-73). Com o
// estoque v2, o total é a soma real dos depósitos (A2). Só os não excluídos, em ordem de nome, como as telas mostram.
import { useMemo } from 'react';
import { useStore } from 'zustand';

import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';
import type { ClassificacaoDoCatalogo, Produto, SaldosDoCatalogo } from '../../dominio/entidades';

export interface ProdutoDaTela extends Produto {
  /** A soma dos depósitos da loja. */
  readonly estoque: number;
  /** O saldo de cada depósito da loja em que há alguma variante do produto (a presença da chave importa). */
  readonly estoquePorDeposito: Readonly<Record<string, number>>;
}

function produtoComSaldo(p: Produto, saldos: SaldosDoCatalogo): ProdutoDaTela {
  const estoquePorDeposito: Record<string, number> = {};
  for (const [depositoId, porVariante] of Object.entries(saldos)) {
    const presentes = p.varianteIds.filter((v) => typeof porVariante[v] === 'number');
    if (presentes.length > 0) estoquePorDeposito[depositoId] = presentes.reduce((t, v) => t + (porVariante[v] ?? 0), 0);
  }
  return { ...p, estoque: Object.values(estoquePorDeposito).reduce((t, n) => t + n, 0), estoquePorDeposito };
}

const porNome = (a: { readonly nome: string }, b: { readonly nome: string }) =>
  a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });

/** Os produtos não excluídos em A-Z, com o saldo. */
export const produtosEmOrdem = (produtos: readonly Produto[], saldos: SaldosDoCatalogo): ProdutoDaTela[] =>
  produtos
    .filter((p) => !p.excluido)
    .map((p) => produtoComSaldo(p, saldos))
    .sort(porNome);

/** As categorias ou coleções não excluídas, em A-Z. */
export const classificacoesEmOrdem = (lista: readonly ClassificacaoDoCatalogo[]): ClassificacaoDoCatalogo[] =>
  lista.filter((c) => !c.excluido).sort(porNome);

/**
 * Os produtos da tela, só depois que os produtos e os saldos chegaram (como o listener que os juntava): antes, a lista
 * vazia, para o estoque de quem ainda carrega não aparecer como zero.
 */
export function useProdutosDaTela(
  produtos: StoreDeColecao<readonly Produto[]>,
  saldos: StoreDeColecao<SaldosDoCatalogo>,
): ProdutoDaTela[] {
  const p = useStore(produtos);
  const s = useStore(saldos);
  return useMemo(
    () => (p.carregada && s.carregada ? produtosEmOrdem(p.valor, s.valor) : []),
    [p.carregada, p.valor, s.carregada, s.valor],
  );
}
