// Os componentes das abas de uma seção (F5-T05.a): o provedor, o conteúdo da aba ativa e o lugar do botão de ação.
// O contexto e o `useAbasDaSecao` ficam em `abas.ts`.
import { Activity, Suspense, useContext, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ContextoDaAbaVisivel, ContextoDasAbas, ContextoDoLugar, useAbasDaSecao, type AbasDaSecao } from './abas';

export function ProvedorDasAbas({ valor, children }: { valor: AbasDaSecao; children: ReactNode }) {
  const [lugar, definir] = useState<HTMLElement | null>(null);
  return (
    <ContextoDasAbas.Provider value={valor}>
      <ContextoDoLugar.Provider value={{ lugar, definir }}>{children}</ContextoDoLugar.Provider>
    </ContextoDasAbas.Provider>
  );
}

/**
 * O conteúdo da aba ativa (a 1ª, se a ativa não existir), carregado sob demanda. As abas já abertas continuam montadas
 * e escondidas (`<Activity>`), como as seções: a busca e os filtros de uma aba sobrevivem à troca, como na tela antiga,
 * em que as abas eram um componente só.
 */
export function ConteudoDaAba({ carregando = null }: { carregando?: ReactNode }) {
  const { abas, ativa } = useAbasDaSecao();
  const aba = abas.find((a) => a.sub === ativa) ?? abas[0];
  const [abertas, setAbertas] = useState<readonly string[]>([]);
  if (aba && !abertas.includes(aba.sub)) setAbertas([...abertas, aba.sub]);
  return abas
    .filter((a) => a === aba || abertas.includes(a.sub))
    .map((a) => (
      <Activity key={a.sub} mode={a === aba ? 'visible' : 'hidden'}>
        <ContextoDaAbaVisivel.Provider value={a === aba}>
          <Suspense fallback={carregando}>
            <a.Tela />
          </Suspense>
        </ContextoDaAbaVisivel.Provider>
      </Activity>
    ));
}

/** Onde o botão de ação da aba ativa aparece, no cabeçalho da seção. */
export function LugarDaAcao({ className }: { className?: string }) {
  const contexto = useContext(ContextoDoLugar);
  return <div ref={contexto?.definir} className={className} />;
}

/** O botão de ação da aba, levado para o `LugarDaAcao` da seção; fora de uma seção com abas, não aparece. */
export function AcaoDaAba({ children }: { children: ReactNode }) {
  const lugar = useContext(ContextoDoLugar)?.lugar;
  const visivel = useContext(ContextoDaAbaVisivel);
  return lugar && visivel ? createPortal(children, lugar) : null;
}
