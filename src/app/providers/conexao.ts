// O estado de conexão do aparelho (F4-T03.e): `online` segue o `navigator.onLine` e os eventos `online` e `offline`.
// Só o ponto de encaixe: o VersionGate (F4-T03.d) não bloqueia sem rede, e o aviso de "sem conexão" vem na F5.
import { createContext, useContext } from 'react';

export interface ValorDaConexao {
  readonly online: boolean;
}

export const ContextoDaConexao = createContext<ValorDaConexao | null>(null);

export function useConexao(): ValorDaConexao {
  const valor = useContext(ContextoDaConexao);
  if (!valor) throw new Error('useConexao fora do ConexaoProvider');
  return valor;
}
