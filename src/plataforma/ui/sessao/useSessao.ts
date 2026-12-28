// Leitura da sessão nos componentes (F4-T01.a): `useSessao(seletor)`, `usePode(acao)` (D-47) e `useRecurso(recurso)`
// (F4-T08.a; D-59).
import { useContext } from 'react';
import { useStore } from 'zustand';

import { ContextoDaStoreDaSessao } from './contexto';
import { podeNaSessao, temRecursoNaSessao, type EstadoDaSessao, type StoreDaSessao } from './store';

function useStoreDaSessao(): StoreDaSessao {
  const store = useContext(ContextoDaStoreDaSessao);
  if (!store) throw new Error('useSessao fora de um ProvedorDaSessao');
  return store;
}

export function useSessao<T>(seletor: (estado: EstadoDaSessao) => T): T {
  return useStore(useStoreDaSessao(), seletor);
}

export const usePode = (acaoId: string): boolean => useSessao(podeNaSessao(acaoId));

export const useRecurso = (recurso: string): boolean => useSessao(temRecursoNaSessao(recurso));

/**
 * Leitura de permissão tolerante à ausência de `ProvedorDaSessao` (testes isolados de tela):
 * quando a sessão está montada (todo o app), confere `podeNaSessao(acaoId)` (e, em escrita, `!soLeitura`). Numa lista
 * de ações, qualquer uma basta (F14-T02.d, como o `acoesQualquer` das seções).
 */
export function usePodeOpcional(
  acaoId: string | readonly string[],
  exigirEscrita = false,
  padraoSemSessao = true,
): boolean {
  const acoes: readonly string[] = typeof acaoId === 'string' ? [acaoId] : acaoId;
  const store = useContext(ContextoDaStoreDaSessao);
  const valor = useStore(
    store ?? ({ getState: () => null, subscribe: () => () => undefined } as unknown as StoreDaSessao),
    (estado) => {
      if (!estado) return padraoSemSessao;
      return acoes.some((acao) => podeNaSessao(acao)(estado)) && (!exigirEscrita || !estado.soLeitura);
    },
  );
  return valor;
}
