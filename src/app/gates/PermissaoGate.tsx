// Mostra o conteúdo só se a sessão pode fazer a ação (F4-T08.a; D-47, plano §4.7). A pergunta é sempre "pode fazer
// esta ação?", nunca "qual é o papel?". Esconder na tela não protege os dados: as regras do Firestore conferem de novo.
import type { ReactNode } from 'react';

import { usePode } from '@plataforma/ui/sessao/useSessao';

interface Props {
  /** O id da ação, como registrado em `plataforma/acesso` (por exemplo, `venda.registrar`). */
  readonly acao: string;
  readonly children: ReactNode;
  /** O que mostrar sem permissão; por padrão, nada. */
  readonly senao?: ReactNode;
}

export function PermissaoGate({ acao, children, senao = null }: Props) {
  return <>{usePode(acao) ? children : senao}</>;
}
