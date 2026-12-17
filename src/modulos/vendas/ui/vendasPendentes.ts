// Fila de vendas gravadas localmente aguardando confirmação do servidor ou recusadas (F9-T05; DoD-18).
// Guardada em `pdv:{uid}:{empresa}:{loja}:pendentes` para sobreviver a recarregamentos offline e permitir restaurar no carrinho.
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import type { Centavos } from '@plataforma/dominio/dinheiro';
import { ehRascunhoDoCarrinho, type RascunhoDoCarrinho } from './carrinho';

export interface VendaPendenteSync {
  readonly id: string;
  readonly rascunho: RascunhoDoCarrinho;
  readonly totalCentavos: Centavos;
  readonly criadaEmMs: number;
}

export interface VendaRejeitadaSync extends VendaPendenteSync {
  readonly codigoErro: string;
}

export interface EstadoDasVendasPendentes {
  readonly versao: 1;
  readonly pendentes: readonly VendaPendenteSync[];
  readonly rejeitadas: readonly VendaRejeitadaSync[];
}

export interface StoreDeVendasPendentes extends StoreApi<EstadoDasVendasPendentes> {
  readonly adicionarPendente: (item: VendaPendenteSync) => void;
  readonly confirmarPendente: (id: string) => void;
  readonly rejeitarPendente: (id: string, codigoErro: string) => void;
  readonly removerRejeitada: (id: string) => void;
}

export const VENDAS_PENDENTES_CHAVE = { area: 'pdv', nome: 'pendentes' } as const;
const ESTADO_VAZIO: EstadoDasVendasPendentes = { versao: 1, pendentes: [], rejeitadas: [] };

const ehObjeto = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function ehPendente(v: unknown): v is VendaPendenteSync {
  return (
    ehObjeto(v) &&
    typeof v['id'] === 'string' &&
    ehRascunhoDoCarrinho(v['rascunho']) &&
    typeof v['totalCentavos'] === 'number' &&
    Number.isInteger(v['totalCentavos']) &&
    typeof v['criadaEmMs'] === 'number' &&
    Number.isFinite(v['criadaEmMs'])
  );
}

function ehRejeitada(v: unknown): v is VendaRejeitadaSync {
  return ehPendente(v) && ehObjeto(v) && typeof v['codigoErro'] === 'string';
}

export function ehEstadoDasVendasPendentes(v: unknown): v is EstadoDasVendasPendentes {
  return (
    ehObjeto(v) &&
    v['versao'] === 1 &&
    Array.isArray(v['pendentes']) &&
    v['pendentes'].every(ehPendente) &&
    Array.isArray(v['rejeitadas']) &&
    v['rejeitadas'].every(ehRejeitada)
  );
}

export function criarStoreDeVendasPendentes(armazenamento: ArmazenamentoDaSessao): StoreDeVendasPendentes {
  const inicial = armazenamento.lerJson(
    VENDAS_PENDENTES_CHAVE.area,
    VENDAS_PENDENTES_CHAVE.nome,
    ehEstadoDasVendasPendentes,
  );
  const store = createStore<EstadoDasVendasPendentes>()(() => inicial ?? ESTADO_VAZIO);
  const gravar = (proximo: EstadoDasVendasPendentes) => {
    store.setState(proximo);
    armazenamento.gravarJson(VENDAS_PENDENTES_CHAVE.area, VENDAS_PENDENTES_CHAVE.nome, proximo);
  };

  return Object.assign(store, {
    adicionarPendente(item: VendaPendenteSync) {
      const atual = store.getState();
      if (atual.pendentes.some((p) => p.id === item.id)) return;
      gravar({ ...atual, pendentes: [...atual.pendentes, item] });
    },
    confirmarPendente(id: string) {
      const atual = store.getState();
      const pendentes = atual.pendentes.filter((p) => p.id !== id);
      if (pendentes.length === atual.pendentes.length) return;
      gravar({ ...atual, pendentes });
    },
    rejeitarPendente(id: string, codigoErro: string) {
      const atual = store.getState();
      const alvo = atual.pendentes.find((p) => p.id === id);
      if (!alvo) return;
      const pendentes = atual.pendentes.filter((p) => p.id !== id);
      const rejeitadas = [...atual.rejeitadas.filter((r) => r.id !== id), { ...alvo, codigoErro }];
      gravar({ ...atual, pendentes, rejeitadas });
    },
    removerRejeitada(id: string) {
      const atual = store.getState();
      const rejeitadas = atual.rejeitadas.filter((r) => r.id !== id);
      if (rejeitadas.length === atual.rejeitadas.length) return;
      gravar({ ...atual, rejeitadas });
    },
  });
}

/** Repõe o rascunho de uma venda recusada no carrinho atual da sessão. */
export function restaurarRascunhoNoCarrinho(
  carrinho: {
    alterar: <K extends 'itens' | 'formaDePagamento' | 'observacao' | 'descontoManual' | 'descontosDesligados'>(
      parte: K,
      atualizacao: RascunhoDoCarrinho[K],
    ) => void;
  },
  rascunho: RascunhoDoCarrinho,
): void {
  carrinho.alterar('itens', rascunho.itens);
  carrinho.alterar('formaDePagamento', rascunho.formaDePagamento);
  carrinho.alterar('observacao', rascunho.observacao);
  carrinho.alterar('descontoManual', rascunho.descontoManual);
  carrinho.alterar('descontosDesligados', rascunho.descontosDesligados);
}
