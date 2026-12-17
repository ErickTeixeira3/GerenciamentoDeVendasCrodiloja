import { createContext, useContext } from 'react';
import type { RepositorioDeEquipe } from '../aplicacao/equipe';

export interface DependenciasDaEquipe {
  readonly repositorio: RepositorioDeEquipe;
}

export const ContextoDaEquipe = createContext<DependenciasDaEquipe | null>(null);

export function useDependenciasDaEquipe(): DependenciasDaEquipe {
  const ctx = useContext(ContextoDaEquipe);
  if (!ctx) throw new Error('useDependenciasDaEquipe precisa de um ProvedorDaEquipe acima na árvore.');
  return ctx;
}
