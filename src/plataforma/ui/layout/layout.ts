// O layout do app para as telas das seções (F5-T03.b2; plano §4.8): o cabeçalho que se esconde no celular deitado e a
// ida a outra seção. O `AppShell` dá o valor pelo `ProvedorDoLayout`; uma tela lê com `useLayoutDoApp`. Fora do shell
// (num teste, por exemplo), o cabeçalho fica visível e as mudanças não fazem nada.
import { createContext, useContext } from 'react';

export interface LayoutDoApp {
  readonly cabecalhoOculto: boolean;
  readonly definirCabecalhoOculto: (oculto: boolean) => void;
  /** Abre a seção pelo id (o trecho da URL), na última aba interna dela. */
  readonly irParaSecao: (secao: string) => void;
}

const nada = () => undefined;

export const LAYOUT_FORA_DO_SHELL: LayoutDoApp = {
  cabecalhoOculto: false,
  definirCabecalhoOculto: nada,
  irParaSecao: nada,
};

export const ContextoDoLayout = createContext<LayoutDoApp>(LAYOUT_FORA_DO_SHELL);

export const useLayoutDoApp = (): LayoutDoApp => useContext(ContextoDoLayout);
