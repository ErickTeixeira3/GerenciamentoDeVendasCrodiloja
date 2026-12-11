// O rascunho do modal de origens (F5-T07; ORIG-06): o nome e o depósito da origem nova e a renomeação em andamento.
// Antes o modal ficava sempre montado para não perder o que foi digitado; agora ele só monta aberto, e o rascunho fica
// nesta store, criada com a sessão e descartada com ela (não passa para outra conta ou loja).
import { createStore, type StoreApi } from 'zustand/vanilla';

export interface RenomeacaoDaOrigem {
  readonly id: string;
  readonly nome: string;
}

export interface RascunhoDasOrigens {
  readonly nome: string;
  /** Vazio = o depósito padrão. */
  readonly depositoId: string;
  readonly renomeacao: RenomeacaoDaOrigem | null;
}

export type StoreDoRascunhoDasOrigens = StoreApi<RascunhoDasOrigens>;

export const RASCUNHO_VAZIO: RascunhoDasOrigens = Object.freeze({ nome: '', depositoId: '', renomeacao: null });

export const criarRascunhoDasOrigens = (): StoreDoRascunhoDasOrigens =>
  createStore<RascunhoDasOrigens>()(() => RASCUNHO_VAZIO);
