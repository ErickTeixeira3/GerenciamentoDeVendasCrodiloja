import type { ReactNode } from 'react';
import { ContextoDoAdmin, type DependenciasDoAdmin } from './dependencias';

export function ProvedorDoAdmin({
  valor,
  children,
}: {
  readonly valor: DependenciasDoAdmin;
  readonly children: ReactNode;
}) {
  return <ContextoDoAdmin.Provider value={valor}>{children}</ContextoDoAdmin.Provider>;
}
