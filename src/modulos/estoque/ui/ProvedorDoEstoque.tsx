// O provedor das dependências do estoque (F5-T05.c): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDoEstoque, type DependenciasDoEstoque } from './dependencias';

export function ProvedorDoEstoque({ valor, children }: { valor: DependenciasDoEstoque; children: ReactNode }) {
  return <ContextoDoEstoque.Provider value={valor}>{children}</ContextoDoEstoque.Provider>;
}
