// O provedor das dependências do histórico de vendas (F5-T04.a): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDoHistorico, type DependenciasDoHistorico } from './dependencias';

export function ProvedorDoHistorico({ valor, children }: { valor: DependenciasDoHistorico; children: ReactNode }) {
  return <ContextoDoHistorico.Provider value={valor}>{children}</ContextoDoHistorico.Provider>;
}
