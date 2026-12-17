// Renderização de slots de interface declarados pelos módulos (F7-T08; D-73; plano §4.8).
import { createContext, Suspense, useContext, type ComponentType, type ReactNode } from 'react';
import { useStore } from 'zustand';

import { temRecurso } from '../../assinatura/assinatura';
import type { PontosDeSlot } from '../../registros/slots';
import { ContextoDaStoreDaSessao } from '../sessao/contexto';
import type { StoreDaSessao } from '../sessao/store';

export type DadosDoSlot = Readonly<Record<string, unknown>>;
export type ComponenteDeSlot = ComponentType<{ readonly dados: DadosDoSlot }>;

const ContextoDosSlots = createContext<PontosDeSlot<ComponenteDeSlot> | null>(null);

export function ProvedorDeSlots({
  valor,
  children,
}: {
  readonly valor: PontosDeSlot<ComponenteDeSlot>;
  readonly children: ReactNode;
}) {
  return <ContextoDosSlots.Provider value={valor}>{children}</ContextoDosSlots.Provider>;
}

function renderizarItens(itens: ReturnType<PontosDeSlot<ComponenteDeSlot>['doSlot']>, dados: DadosDoSlot) {
  return (
    <>
      {itens.map((c) => {
        const Componente = c.componente;
        return (
          <Suspense key={c.id} fallback={null}>
            <Componente dados={dados} />
          </Suspense>
        );
      })}
    </>
  );
}

function SlotComSessao({
  store,
  pontos,
  nome,
  dados,
  fallback,
}: {
  readonly store: StoreDaSessao;
  readonly pontos: PontosDeSlot<ComponenteDeSlot>;
  readonly nome: string;
  readonly dados: DadosDoSlot;
  readonly fallback?: ReactNode;
}) {
  const recursos = useStore(store, (s) => s.recursos);
  const itens = pontos.doSlot(nome, (r) => temRecurso({ recursos }, r));
  if (itens.length === 0) return fallback ?? null;
  return renderizarItens(itens, dados);
}

/** Desenha os componentes registrados em `nome`, em `ordem`, filtrando por `requerRecurso` quando há sessão ativa. */
export function Slot({
  nome,
  dados,
  fallback = null,
}: {
  readonly nome: string;
  readonly dados: DadosDoSlot;
  readonly fallback?: ReactNode;
}) {
  const pontos = useContext(ContextoDosSlots);
  const store = useContext(ContextoDaStoreDaSessao);
  if (!pontos) return fallback;
  if (store) return <SlotComSessao store={store} pontos={pontos} nome={nome} dados={dados} fallback={fallback} />;
  const itens = pontos.doSlot(nome, () => true);
  if (itens.length === 0) return fallback;
  return renderizarItens(itens, dados);
}
