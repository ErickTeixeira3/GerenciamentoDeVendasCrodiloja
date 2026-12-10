// Store da sessão (F4-T01.a; D-47, D-72; plano §4.2 e §4.5). Criada pela raiz de composição da sessão, ao entrar numa
// empresa e loja, e descartada com ela: a conta, o contexto (empresa e loja) e o ator, com as permissões efetivas.
// Store *vanilla* do Zustand: sem React aqui; os componentes a leem por `useSessao` (`ProvedorDaSessao.tsx`).
// O ator muda sem trocar a sessão quando as permissões do membro mudarem (F6, listener de `Membros`).
import { createStore, type StoreApi } from 'zustand/vanilla';

import { acessaLoja, podeNaLoja } from '../../aplicacao/participacoes';
import type { ContaLogada } from '../../aplicacao/autenticacao';
import type { ContextoDaSessao } from '../../aplicacao/portas';
import type { Ator } from '../../acesso/acesso';

export interface EstadoDaSessao {
  readonly conta: ContaLogada;
  readonly contexto: ContextoDaSessao;
  readonly ator: Ator;
  /** Troca o ator (permissões atualizadas), sem trocar a sessão. */
  readonly atualizarAtor: (ator: Ator) => void;
}

export type StoreDaSessao = StoreApi<EstadoDaSessao>;

export function criarStoreDaSessao(conta: ContaLogada, contexto: ContextoDaSessao, ator: Ator): StoreDaSessao {
  if (conta.uid !== contexto.uid) throw new Error(`Sessão de ${contexto.uid} aberta para a conta ${conta.uid}`);
  return createStore<EstadoDaSessao>()((set) => ({
    conta,
    contexto,
    ator,
    atualizarAtor: (novo) => set({ ator: novo }),
  }));
}

/** Seletores: o código pergunta "pode fazer esta ação?" (D-47), nunca "qual é o papel?". */
export const podeNaSessao =
  (acaoId: string) =>
  (estado: EstadoDaSessao): boolean =>
    podeNaLoja(estado.ator, acaoId, estado.contexto.lojaId);

export const acessaALojaDaSessao = (estado: EstadoDaSessao): boolean => acessaLoja(estado.ator, estado.contexto.lojaId);
