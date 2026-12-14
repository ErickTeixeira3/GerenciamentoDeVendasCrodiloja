// O provedor das dependências da precificação (F5-T06.a): a raiz de composição o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDaPrecificacao, type DependenciasDaPrecificacao } from './dependencias';

export function ProvedorDaPrecificacao({
  valor,
  children,
}: {
  valor: DependenciasDaPrecificacao;
  children: ReactNode;
}) {
  return <ContextoDaPrecificacao.Provider value={valor}>{children}</ContextoDaPrecificacao.Provider>;
}
