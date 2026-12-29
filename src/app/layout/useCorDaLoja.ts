// A cor da loja no shell (F14-T06; D-53, AF-32): a opção que a loja escolheu (`marca.tema`, lida na entrada) vai para o
// `<html data-cor>` enquanto a loja está aberta; ao sair dela, volta a padrão. A opção que não existe cai na padrão.
import { useEffect } from 'react';

import { aplicarCorDaLoja } from '@plataforma/ui/estilos/temas';

export function useCorDaLoja(cor: string | null, raiz: HTMLElement = document.documentElement): void {
  useEffect(() => {
    aplicarCorDaLoja(raiz, cor);
    return () => {
      aplicarCorDaLoja(raiz, null);
    };
  }, [cor, raiz]);
}
