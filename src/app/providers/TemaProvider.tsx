// Aplica o tema no `<html data-theme>` e o guarda no aparelho (F4-T03.b).
import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { COR_THEME_META } from '@plataforma/ui/estilos/temas';

import { CHAVE_DO_TEMA, ContextoDoTema, lerTemaSalvo, type Tema } from './tema';

export function TemaProvider({ children }: { readonly children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(() => lerTemaSalvo(localStorage));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    localStorage.setItem(CHAVE_DO_TEMA, tema);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_THEME_META[tema]);
  }, [tema]);

  const valor = useMemo(
    () => ({ tema, alternar: () => setTema((anterior) => (anterior === 'dark' ? 'light' : 'dark')) }),
    [tema],
  );
  return <ContextoDoTema value={valor}>{children}</ContextoDoTema>;
}
