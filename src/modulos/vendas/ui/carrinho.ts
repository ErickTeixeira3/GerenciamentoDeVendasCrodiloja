// O carrinho do PDV como rascunho da sessão (F4-T01.d; D-24, SHELL-10; plano §4.6 e §4.7): itens, forma de pagamento,
// observação e campo de desconto, guardados em `pdv:{uid}:{empresa}:{loja}:carrinho` a cada mudança. Sobrevive à
// troca de tela e ao recarregamento; outra conta ou outra loja no aparelho tem o próprio rascunho. Um rascunho que não
// passa na validação (corrompido ou de outra versão) é descartado. Store *vanilla* do Zustand, criada com a sessão.
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { CAMPO_INICIAL, type CampoDeDesconto } from '../dominio/checkout/campoDeDesconto';
import type { ItemDoCarrinho } from '../dominio/checkout/carrinho';

export interface RascunhoDoCarrinho {
  readonly versao: 1;
  readonly itens: readonly ItemDoCarrinho[];
  readonly formaDePagamento: string;
  readonly observacao: string;
  readonly campo: CampoDeDesconto;
}

export const RASCUNHO_VAZIO: RascunhoDoCarrinho = {
  versao: 1,
  itens: [],
  formaDePagamento: 'pix',
  observacao: '',
  campo: CAMPO_INICIAL,
};

export const CARRINHO = { area: 'pdv', nome: 'carrinho' } as const;

type Objeto = Readonly<Record<string, unknown>>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehTextoOuNulo = (v: unknown) => v === null || typeof v === 'string';
const ehCentavos = (v: unknown) => Number.isInteger(v);

function ehItem(v: unknown): v is ItemDoCarrinho {
  if (!ehObjeto(v) || !ehObjeto(v['preco'])) return false;
  const preco = v['preco'];
  return (
    typeof v['produtoId'] === 'string' &&
    typeof v['nome'] === 'string' &&
    typeof v['quantidade'] === 'number' &&
    v['quantidade'] > 0 &&
    ehCentavos(v['precoCustoCentavos']) &&
    ehTextoOuNulo(v['categoriaId']) &&
    ehTextoOuNulo(v['colecaoId']) &&
    ehCentavos(preco['precoUnitarioCentavos']) &&
    ehCentavos(preco['precoTabelaCentavos']) &&
    typeof preco['origemPreco'] === 'string' &&
    ehTextoOuNulo(preco['regraId']) &&
    ehTextoOuNulo(preco['regraNome'])
  );
}

function ehCampo(v: unknown): v is CampoDeDesconto {
  if (!ehObjeto(v) || !ehObjeto(v['entrada'])) return false;
  const entrada = v['entrada'];
  const entradaValida =
    (entrada['modo'] === 'valor' && ehCentavos(entrada['centavos'])) ||
    (entrada['modo'] === 'percentual' && ehCentavos(entrada['bp']));
  return (
    entradaValida &&
    typeof v['editado'] === 'boolean' &&
    ehCentavos(v['automaticoAnterior']) &&
    ['AUTO', 'MANUAL', 'REGRA_ORIGEM'].includes(v['modo'] as string)
  );
}

export function ehRascunhoDoCarrinho(v: unknown): v is RascunhoDoCarrinho {
  return (
    ehObjeto(v) &&
    v['versao'] === 1 &&
    Array.isArray(v['itens']) &&
    v['itens'].every(ehItem) &&
    typeof v['formaDePagamento'] === 'string' &&
    typeof v['observacao'] === 'string' &&
    ehCampo(v['campo'])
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
