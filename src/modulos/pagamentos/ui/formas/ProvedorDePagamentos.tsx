// O provedor das dependências de pagamentos (F5-T06.d): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDePagamentos, type DependenciasDePagamentos } from './dependencias';

export function ProvedorDePagamentos({ valor, children }: { valor: DependenciasDePagamentos; children: ReactNode }) {
  return <ContextoDePagamentos.Provider value={valor}>{children}</ContextoDePagamentos.Provider>;
}
