import { createContext, useContext } from 'react';
import type { RepositorioDaEmpresa } from '../aplicacao/empresa';

export interface DependenciasDaEmpresa {
  readonly repositorio: RepositorioDaEmpresa;
}

export const ContextoDaEmpresa = createContext<DependenciasDaEmpresa | null>(null);

export function useDependenciasDaEmpresa(): DependenciasDaEmpresa {
  const ctx = useContext(ContextoDaEmpresa);
  if (!ctx) throw new Error('useDependenciasDaEmpresa precisa de um ProvedorDaEmpresa acima na árvore.');
  return ctx;
}
