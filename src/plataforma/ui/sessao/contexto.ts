// O contexto React que leva a store da sessão aos componentes (F4-T01.a).
import { createContext } from 'react';

import type { StoreDaSessao } from './store';

export const ContextoDaStoreDaSessao = createContext<StoreDaSessao | null>(null);
