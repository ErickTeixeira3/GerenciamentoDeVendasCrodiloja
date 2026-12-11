// As abas de uma seção (F5-T05.a; plano §4.8; D-73): a tela da seção (do módulo dono dela) desenha o título e a barra
// de abas com `useAbasDaSecao`, e o conteúdo da aba ativa com `ConteudoDaAba`; cada aba pode ser de outro módulo, que a
// declarou (`AbaDef`). O botão de ação de uma aba ("Novo Produto", "Nova Promoção") fica no cabeçalho da seção: a aba
// o põe com `AcaoDaAba`, e a seção diz onde, com `LugarDaAcao`. O `app/` dá as abas pelo `ProvedorDasAbas`
// (`ProvedorDasAbas.tsx`).
import { createContext, useContext, type ComponentType } from 'react';

export interface AbaDaSecao {
  /** O trecho da URL. */
  readonly sub: string;
  /** O rótulo, já no idioma da loja. */
  readonly rotulo: string;
  readonly icone?: ComponentType<{ size?: number }> | undefined;
  /** O número que aparece no rótulo; ausente = sem contagem. */
  readonly contagem?: number | undefined;
  readonly Tela: ComponentType;
}

export interface AbasDaSecao {
  readonly abas: readonly AbaDaSecao[];
  /** A sub da aba ativa. */
  readonly ativa: string;
  readonly irPara: (sub: string) => void;
}

export const ContextoDasAbas = createContext<AbasDaSecao | null>(null);

export interface LugarDaAcaoDef {
  readonly lugar: HTMLElement | null;
  readonly definir: (lugar: HTMLElement | null) => void;
}

export const ContextoDoLugar = createContext<LugarDaAcaoDef | null>(null);

/** Se a aba em volta é a visível: a ação de uma aba escondida não vai para o cabeçalho. */
export const ContextoDaAbaVisivel = createContext(true);

export function useAbasDaSecao(): AbasDaSecao {
  const abas = useContext(ContextoDasAbas);
  if (!abas) throw new Error('A tela da seção precisa do ProvedorDasAbas.');
  return abas;
}
