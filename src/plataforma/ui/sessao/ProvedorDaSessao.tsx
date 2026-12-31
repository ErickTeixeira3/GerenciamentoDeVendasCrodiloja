// A store da sessão para os componentes (F4-T01.a). O app põe o `ProvedorDaSessao` em volta da loja aberta; os
// componentes leem com `useSessao(seletor)` e perguntam permissões com `usePodeOpcional(acao)` (D-47), de `useSessao.ts`.
import type { ReactNode } from 'react';

import { ContextoDaStoreDaSessao } from './contexto';
import type { StoreDaSessao } from './store';

export function ProvedorDaSessao({ store, children }: { store: StoreDaSessao; children: ReactNode }) {
  return <ContextoDaStoreDaSessao.Provider value={store}>{children}</ContextoDaStoreDaSessao.Provider>;
}
