// O provedor das dependências das promoções (F5-T06.c): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDasPromocoes, type DependenciasDasPromocoes } from './dependencias';

export function ProvedorDasPromocoes({ valor, children }: { valor: DependenciasDasPromocoes; children: ReactNode }) {
  return <ContextoDasPromocoes.Provider value={valor}>{children}</ContextoDasPromocoes.Provider>;
}
