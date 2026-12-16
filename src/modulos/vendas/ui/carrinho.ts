// O carrinho do PDV como rascunho da sessão (F4-T01.d, F7-T02; D-12, D-24, SHELL-10; plano §4.6 e §4.7): itens,
// forma de pagamento, observação, desconto manual e descontos automáticos desligados, guardados em
// `pdv:{uid}:{empresa}:{loja}:carrinho`. Rascunho de versão anterior ou corrompido é descartado na leitura.
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { ZERO, type Ajuste } from '@plataforma/dominio/dinheiro';
import type { ItemDoCarrinho } from '../dominio/checkout/carrinho';

export interface RascunhoDoCarrinho {
  readonly versao: 2;
  readonly itens: readonly ItemDoCarrinho[];
  readonly formaDePagamento: string;
  readonly observacao: string;
  readonly descontoManual: Ajuste;
  readonly descontosDesligados: readonly string[];
}

export const DESCONTO_MANUAL_ZERADO: Ajuste = { modo: 'valor', centavos: ZERO };

export const RASCUNHO_VAZIO: RascunhoDoCarrinho = {
  versao: 2,
  itens: [],
  formaDePagamento: 'pix',
  observacao: '',
  descontoManual: DESCONTO_MANUAL_ZERADO,
  descontosDesligados: [],
};

export const CARRINHO = { area: 'pdv', nome: 'carrinho' } as const;

type Objeto = Readonly<Record<string, unknown>>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehTextoOuNulo = (v: unknown) => v === null || typeof v === 'string';
const ehInteiroNaoNegativo = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

function ehItem(v: unknown): v is ItemDoCarrinho {
  if (!ehObjeto(v) || !ehObjeto(v['preco'])) return false;
  const preco = v['preco'];
  return (
    typeof v['produtoId'] === 'string' &&
    typeof v['nome'] === 'string' &&
    typeof v['quantidade'] === 'number' &&
    v['quantidade'] > 0 &&
    Number.isInteger(v['precoCustoCentavos']) &&
    ehTextoOuNulo(v['categoriaId']) &&
    ehTextoOuNulo(v['colecaoId']) &&
    Number.isInteger(preco['precoUnitarioCentavos']) &&
    Number.isInteger(preco['precoTabelaCentavos']) &&
    typeof preco['origemPreco'] === 'string' &&
    ehTextoOuNulo(preco['regraId']) &&
    ehTextoOuNulo(preco['regraNome'])
  );
}

function ehAjuste(v: unknown): v is Ajuste {
  if (!ehObjeto(v)) return false;
  if (v['modo'] === 'valor') return ehInteiroNaoNegativo(v['centavos']);
  if (v['modo'] === 'percentual') return ehInteiroNaoNegativo(v['bp']);
  return false;
}

export function ehRascunhoDoCarrinho(v: unknown): v is RascunhoDoCarrinho {
  return (
    ehObjeto(v) &&
    v['versao'] === 2 &&
    Array.isArray(v['itens']) &&
    v['itens'].every(ehItem) &&
    typeof v['formaDePagamento'] === 'string' &&
    typeof v['observacao'] === 'string' &&
    ehAjuste(v['descontoManual']) &&
    Array.isArray(v['descontosDesligados']) &&
    v['descontosDesligados'].every((x) => typeof x === 'string')
  );
}

export type Atualizacao<V> = V | ((atual: V) => V);
type Editavel = Exclude<keyof RascunhoDoCarrinho, 'versao'>;

export interface StoreDoCarrinho extends StoreApi<RascunhoDoCarrinho> {
  /** Muda uma parte do rascunho, com valor ou função (como o `setState` do React), e guarda no aparelho. */
  alterar<K extends Editavel>(parte: K, atualizacao: Atualizacao<RascunhoDoCarrinho[K]>): void;
}

export function criarCarrinhoDaSessao(armazenamento: ArmazenamentoDaSessao): StoreDoCarrinho {
  const guardado = armazenamento.lerJson(CARRINHO.area, CARRINHO.nome, ehRascunhoDoCarrinho);
  const store = createStore<RascunhoDoCarrinho>()(() => guardado ?? RASCUNHO_VAZIO);
  store.subscribe((rascunho) => armazenamento.gravarJson(CARRINHO.area, CARRINHO.nome, rascunho));
  return Object.assign(store, {
    alterar<K extends Editavel>(parte: K, atualizacao: Atualizacao<RascunhoDoCarrinho[K]>) {
      const atual = store.getState()[parte];
      const novo =
        typeof atualizacao === 'function'
          ? (atualizacao as (atual: RascunhoDoCarrinho[K]) => RascunhoDoCarrinho[K])(atual)
          : atualizacao;
      if (novo !== atual) store.setState({ [parte]: novo } as Partial<RascunhoDoCarrinho>);
    },
  });
}
