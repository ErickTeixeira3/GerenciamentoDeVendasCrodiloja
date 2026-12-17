import type { ReactNode } from 'react';
import { ContextoDaEquipe, type DependenciasDaEquipe } from './dependencias';

export function ProvedorDaEquipe({
  valor,
  children,
}: {
  readonly valor: DependenciasDaEquipe;
  readonly children: ReactNode;
}) {
  return <ContextoDaEquipe.Provider value={valor}>{children}</ContextoDaEquipe.Provider>;
}
