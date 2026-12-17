import type { ReactNode } from 'react';
import { ContextoDaEmpresa, type DependenciasDaEmpresa } from './dependencias';

export function ProvedorDaEmpresa({
  valor,
  children,
}: {
  readonly valor: DependenciasDaEmpresa;
  readonly children: ReactNode;
}) {
  return <ContextoDaEmpresa.Provider value={valor}>{children}</ContextoDaEmpresa.Provider>;
}
