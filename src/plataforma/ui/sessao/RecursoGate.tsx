// Mostra o conteúdo só se o plano da empresa tem o recurso ligado (F4-T08.a; D-59, plano §4.7). Recurso que o plano
// não cita fica desligado. Até a F6, os recursos são os do plano interno. Desde a F14-T02.d fica na `plataforma/ui`, ao
// lado do `PermissaoGate`; as seções e as abas pedem o recurso pelo `requerRecurso` (F14-T02.c).
import type { ReactNode } from 'react';

import { useRecurso } from './useSessao';

interface Props {
  /** O nome do recurso no plano (`PlanoDef.recursos`). */
  readonly recurso: string;
  readonly children: ReactNode;
  /** O que mostrar com o recurso desligado; por padrão, nada. */
  readonly senao?: ReactNode;
}

export function RecursoGate({ recurso, children, senao = null }: Props) {
  return <>{useRecurso(recurso) ? children : senao}</>;
}
