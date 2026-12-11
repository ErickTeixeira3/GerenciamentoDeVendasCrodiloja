// O provedor do layout do app (F5-T03.b2): o `AppShell` o põe em volta das seções.
import type { ReactNode } from 'react';

import { ContextoDoLayout, type LayoutDoApp } from './layout';

export function ProvedorDoLayout({ valor, children }: { valor: LayoutDoApp; children: ReactNode }) {
  return <ContextoDoLayout.Provider value={valor}>{children}</ContextoDoLayout.Provider>;
}
