import { createContext, useContext } from 'react';
import type { RepositorioDoAdmin } from '../aplicacao/admin';

export interface DependenciasDoAdmin {
  readonly repositorio: RepositorioDoAdmin;
  readonly navegarParaEmpresa: (empresaId: string, lojaId: string) => void;
}

export const ContextoDoAdmin = createContext<DependenciasDoAdmin | null>(null);

export function useDependenciasDoAdmin(): DependenciasDoAdmin {
  const ctx = useContext(ContextoDoAdmin);
  if (!ctx) throw new Error('useDependenciasDoAdmin precisa de um ProvedorDoAdmin acima na árvore.');
  return ctx;
}
