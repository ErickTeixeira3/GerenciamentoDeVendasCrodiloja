// Leitura da sessão nos componentes (F4-T01.a): `useSessao(seletor)` e `usePode(acao)` (D-47).
import { useContext } from 'react';
import { useStore } from 'zustand';

import { ContextoDaStoreDaSessao } from './contexto';
import { podeNaSessao, type EstadoDaSessao, type StoreDaSessao } from './store';

function useStoreDaSessao(): StoreDaSessao {
  const store = useContext(ContextoDaStoreDaSessao);
  if (!store) throw new Error('useSessao fora de um ProvedorDaSessao');
  return store;
}

export function useSessao<T>(seletor: (estado: EstadoDaSessao) => T): T {
  return useStore(useStoreDaSessao(), seletor);
}

export const usePode = (acaoId: string): boolean => useSessao(podeNaSessao(acaoId));
