// Mostra o conteúdo só se a sessão pode fazer a ação (F4-T08.a; D-47, plano §4.7). A pergunta é sempre "pode fazer
// esta ação?", nunca "qual é o papel?". Esconder na tela não protege os dados: as regras do Firestore conferem de novo.
// Desde a F14-T02.d fica na `plataforma/ui`, para as telas dos módulos o usarem onde a permissão só decide o que
// aparece; onde ela vira um valor (desabilitar um campo, passar ou não um callback), a tela usa o `usePodeOpcional`.
import type { ReactNode } from 'react';

import { usePodeOpcional } from './useSessao';

interface Props {
  /** O id da ação, como registrado em `plataforma/acesso` (por exemplo, `venda.registrar`); numa lista, qualquer uma basta. */
  readonly acao: string | readonly string[];
  /** Exige também a sessão em escrita: some com a empresa suspensa ou a loja encerrada (F12-T04). */
  readonly escrita?: boolean;
  readonly children: ReactNode;
  /** O que mostrar sem permissão; por padrão, nada. */
  readonly senao?: ReactNode;
}

/** Fora de um `ProvedorDaSessao` (o teste isolado de uma tela), mostra o conteúdo, como o `usePodeOpcional`. */
export function PermissaoGate({ acao, escrita = false, children, senao = null }: Props) {
  return <>{usePodeOpcional(acao, escrita) ? children : senao}</>;
}
