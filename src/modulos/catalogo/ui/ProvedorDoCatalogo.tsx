// O provedor das dependências do catálogo (F5-T05): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDoCatalogo, type DependenciasDoCatalogo } from './dependencias';

export function ProvedorDoCatalogo({ valor, children }: { valor: DependenciasDoCatalogo; children: ReactNode }) {
  return <ContextoDoCatalogo.Provider value={valor}>{children}</ContextoDoCatalogo.Provider>;
}
