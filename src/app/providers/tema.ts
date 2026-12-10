// O tema do app (F4-T03.b; antes no `App.jsx`): claro por padrão, escuro por escolha, guardado no aparelho em
// `crodiloja_theme`, que o script anti-flash do `index.html` também lê antes de haver conta (SHELL-06, SHELL-07).
import { createContext, useContext } from 'react';

export type Tema = 'light' | 'dark';

export const CHAVE_DO_TEMA = 'crodiloja_theme';

export const lerTemaSalvo = (armazenamento: Pick<Storage, 'getItem'>): Tema =>
  armazenamento.getItem(CHAVE_DO_TEMA) === 'dark' ? 'dark' : 'light';

export interface ValorDoTema {
  readonly tema: Tema;
  readonly alternar: () => void;
}

export const ContextoDoTema = createContext<ValorDoTema | null>(null);

export function useTema(): ValorDoTema {
  const valor = useContext(ContextoDoTema);
  if (!valor) throw new Error('useTema fora do TemaProvider');
  return valor;
}
