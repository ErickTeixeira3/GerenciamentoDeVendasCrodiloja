// Os componentes das abas de uma seção (F5-T05.a): o provedor, o conteúdo da aba ativa e o lugar do botão de ação.
// O contexto e o `useAbasDaSecao` ficam em `abas.ts`.
import { Suspense, useContext, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  ContextoDaAbaAtual,
  ContextoDaMemoria,
  ContextoDasAbas,
  ContextoDoLugar,
  useAbasDaSecao,
  type AbasDaSecao,
} from './abas';

export function ProvedorDasAbas({ valor, children }: { valor: AbasDaSecao; children: ReactNode }) {
  const [lugar, definir] = useState<HTMLElement | null>(null);
  const [memoria] = useState(() => new Map<string, unknown>());
  return (
    <ContextoDasAbas.Provider value={valor}>
      <ContextoDaMemoria.Provider value={memoria}>
        <ContextoDoLugar.Provider value={{ lugar, definir }}>{children}</ContextoDoLugar.Provider>
      </ContextoDaMemoria.Provider>
    </ContextoDasAbas.Provider>
  );
}

/**
 * O conteúdo da aba ativa (a 1ª, se a ativa não existir), carregado sob demanda. Só a ativa fica montada, como na tela
 * antiga (o mesmo texto em duas abas não aparece duas vezes na página); a busca e os filtros de cada aba sobrevivem à
 * troca pelo `useEstadoDaAba`.
 */
export function ConteudoDaAba({ carregando = null }: { carregando?: ReactNode }) {
  const { abas, ativa } = useAbasDaSecao();
  const aba = abas.find((a) => a.sub === ativa) ?? abas[0];
  if (!aba) return null;
  return (
    <ContextoDaAbaAtual.Provider key={aba.sub} value={aba.sub}>
      <Suspense fallback={carregando}>
        <aba.Tela />
      </Suspense>
    </ContextoDaAbaAtual.Provider>
  );
}

/** Onde o botão de ação da aba ativa aparece, no cabeçalho da seção. */
export function LugarDaAcao({ className }: { className?: string | undefined }) {
  const contexto = useContext(ContextoDoLugar);
  return <div ref={contexto?.definir} className={className} />;
}

/** O botão de ação da aba, levado para o `LugarDaAcao` da seção; fora de uma seção com abas, não aparece. */
export function AcaoDaAba({ children }: { children: ReactNode }) {
  const lugar = useContext(ContextoDoLugar)?.lugar;
  return lugar ? createPortal(children, lugar) : null;
}
