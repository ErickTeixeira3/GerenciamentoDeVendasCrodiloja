// O estado de conexão do aparelho e desvio do relógio (F4-T03.e, F9-T05):
// `online` segue `navigator.onLine` e os eventos `online`/`offline`; `relogioDesajustado` acusa > 5 min de diferença.
import { createContext, useContext } from 'react';

export interface ValorDaConexao {
  readonly online: boolean;
  readonly relogioDesajustado: boolean;
  readonly desvioMs: number;
}

export const ContextoDaConexao = createContext<ValorDaConexao | null>(null);

export function useConexao(): ValorDaConexao {
  const valor = useContext(ContextoDaConexao);
  if (!valor) throw new Error('useConexao fora do ConexaoProvider');
  return valor;
}
