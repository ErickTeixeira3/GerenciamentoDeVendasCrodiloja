// O carrinho do PDV como rascunho da sessão (F4-T01.d, F7-T02; D-12, D-24, SHELL-10; plano §4.6 e §4.7): itens,
// forma de pagamento, observação, desconto manual e descontos automáticos desligados, guardados em
// `pdv:{uid}:{empresa}:{loja}:carrinho`. Rascunho de versão anterior ou corrompido é descartado na leitura.
// Desde a F13-T05 (AF-27; plano §4.6, passo 1), o rascunho guarda o id da venda (`vendaId`), gerado no aparelho
// assim que o carrinho recebe o 1º item: reenviar a mesma venda usa o mesmo id e não cria outra. O campo é opcional
// (sem subir a versão): um rascunho da v2.0.2 com itens ganha o id ao ser lido.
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
  /** O id da venda deste rascunho; existe enquanto houver itens (AF-27). */
  readonly vendaId?: string;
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
    v['descontosDesligados'].every((x) => typeof x === 'string') &&
    (v['vendaId'] === undefined || (typeof v['vendaId'] === 'string' && v['vendaId'] !== ''))
  );
}

export type Atualizacao<V> = V | ((atual: V) => V);
/** As partes que a tela muda; o id da venda é do próprio carrinho (AF-27). */
export type ParteEditavel = Exclude<keyof RascunhoDoCarrinho, 'versao' | 'vendaId'>;

export interface StoreDoCarrinho extends StoreApi<RascunhoDoCarrinho> {
  /** Muda uma parte do rascunho, com valor ou função (como o `setState` do React), e guarda no aparelho. */
  alterar<K extends ParteEditavel>(parte: K, atualizacao: Atualizacao<RascunhoDoCarrinho[K]>): void;
  /** A venda do rascunho foi registrada: o id dela sai, e os itens que sobrarem ficam com um id novo (AF-27). */
  encerrarVenda(): void;
  /** Repõe um rascunho guardado (o de uma venda recusada), com o id da venda dele (AF-27). */
  restaurar(rascunho: RascunhoDoCarrinho): void;
}

/** O rascunho com o id da venda só quando há itens: o dado, o que já tinha, ou um novo. */
function comVendaId(rascunho: RascunhoDoCarrinho, novoId: () => string, id = rascunho.vendaId): RascunhoDoCarrinho {
  const { vendaId: _semId, ...semId } = rascunho;
  if (rascunho.itens.length === 0) return semId;
  return { ...semId, vendaId: id ?? novoId() };
}

export function criarCarrinhoDaSessao(armazenamento: ArmazenamentoDaSessao, novoId: () => string): StoreDoCarrinho {
  const guardado = armazenamento.lerJson(CARRINHO.area, CARRINHO.nome, ehRascunhoDoCarrinho);
  const inicial = guardado ? comVendaId(guardado, novoId) : RASCUNHO_VAZIO;
  const store = createStore<RascunhoDoCarrinho>()(() => inicial);
  store.subscribe((rascunho) => armazenamento.gravarJson(CARRINHO.area, CARRINHO.nome, rascunho));
  if (guardado && inicial.vendaId !== guardado.vendaId) armazenamento.gravarJson(CARRINHO.area, CARRINHO.nome, inicial);
  return Object.assign(store, {
    alterar<K extends ParteEditavel>(parte: K, atualizacao: Atualizacao<RascunhoDoCarrinho[K]>) {
      const estado = store.getState();
      const atual = estado[parte];
      const novo =
        typeof atualizacao === 'function'
          ? (atualizacao as (atual: RascunhoDoCarrinho[K]) => RascunhoDoCarrinho[K])(atual)
          : atualizacao;
      if (novo === atual) return;
      const proximo = { ...estado, [parte]: novo };
      store.setState(parte === 'itens' ? comVendaId(proximo, novoId) : proximo, true);
    },
    encerrarVenda() {
      const estado = store.getState();
      const { vendaId: _vendida, ...semId } = estado;
      store.setState(comVendaId(semId, novoId), true);
    },
    restaurar(rascunho: RascunhoDoCarrinho) {
      store.setState(comVendaId(rascunho, novoId), true);
    },
  });
}
