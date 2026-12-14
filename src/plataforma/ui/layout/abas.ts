// As abas de uma seção (F5-T05.a; plano §4.8; D-73): a tela da seção (do módulo dono dela) desenha o título e a barra
// de abas com `useAbasDaSecao`, e o conteúdo da aba ativa com `ConteudoDaAba`; cada aba pode ser de outro módulo, que a
// declarou (`AbaDef`). O botão de ação de uma aba ("Novo Produto", "Nova Promoção") fica no cabeçalho da seção: a aba
// o põe com `AcaoDaAba`, e a seção diz onde, com `LugarDaAcao`. O `app/` dá as abas pelo `ProvedorDasAbas`
// (`ProvedorDasAbas.tsx`).
import { createContext, useContext, useState, type ComponentType, type Dispatch, type SetStateAction } from 'react';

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

/** A memória das abas da seção (a busca e os filtros de cada uma), que dura enquanto a seção estiver montada. */
export const ContextoDaMemoria = createContext<Map<string, unknown> | null>(null);

/** A sub da aba em volta, para a memória separar o estado de cada aba. */
export const ContextoDaAbaAtual = createContext('');

/**
 * Um estado da aba que sobrevive à troca de aba (como na tela antiga, em que as abas eram um componente só): só a aba
 * ativa fica montada, e o valor fica guardado na seção. Sem chave ou fora de uma seção com abas, é um estado comum.
 */
export function useEstadoDaAba<T>(chave: string | undefined, inicial: T): [T, Dispatch<SetStateAction<T>>] {
  const memoria = useContext(ContextoDaMemoria);
  const sub = useContext(ContextoDaAbaAtual);
  const k = chave && memoria ? `${sub}/${chave}` : null;
  const [valor, setValor] = useState<T>(() => (k && memoria?.has(k) ? (memoria.get(k) as T) : inicial));
  const definir: Dispatch<SetStateAction<T>> = (novo) =>
    setValor((atual) => {
      const proximo = typeof novo === 'function' ? (novo as (anterior: T) => T)(atual) : novo;
      if (k) memoria?.set(k, proximo);
      return proximo;
    });
  return [valor, definir];
}

export function useAbasDaSecao(): AbasDaSecao {
  const abas = useContext(ContextoDasAbas);
  if (!abas) throw new Error('A tela da seção precisa do ProvedorDasAbas.');
  return abas;
}
