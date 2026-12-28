// O contexto que o provedor do exemplo dá à tela dele (F14-T02.f): a loja da sessão.
import { createContext } from 'react';

export const ContextoDoExemplo = createContext<string | null>(null);
