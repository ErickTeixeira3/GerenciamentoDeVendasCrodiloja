// O provedor das dependências do PDV (F5-T03.b2): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDoPdv, type DependenciasDoPdv } from './dependencias';

export function ProvedorDoPdv({ valor, children }: { valor: DependenciasDoPdv; children: ReactNode }) {
  return <ContextoDoPdv.Provider value={valor}>{children}</ContextoDoPdv.Provider>;
}
