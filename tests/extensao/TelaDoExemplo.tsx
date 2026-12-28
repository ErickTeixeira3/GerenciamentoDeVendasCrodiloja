// Os componentes do módulo de exemplo (F4-T08.d, F14-T02.f): o ícone do menu, a tela da seção, o provedor das telas no
// shell e a contribuição de slot.
import { useContext } from 'react';

import type { PropsDoProvedorDoShell } from '@app/layout/provedoresDoShell';
import type { ComponenteDeSlot } from '@plataforma/ui/layout/Slots';

import { ContextoDoExemplo } from './contextoDoExemplo';

export function IconeDoExemplo({ size = 16 }: { size?: number }) {
  return <span data-tamanho={size}>★</span>;
}

/** A tela do exemplo: lê a sessão sozinha e, com o provedor do exemplo no shell, a loja que ele lhe dá. */
export function TelaDoExemplo() {
  const loja = useContext(ContextoDoExemplo);
  return <p>{loja ? `Resumo de exemplo da loja ${loja}` : 'Resumo de exemplo'}</p>;
}

/** O provedor do exemplo (F14-T02.e): monta a dependência da tela a partir do contexto do shell. */
export function ProvedorDoExemplo({ contexto, children }: PropsDoProvedorDoShell) {
  return <ContextoDoExemplo.Provider value={contexto.onde.lojaId}>{children}</ContextoDoExemplo.Provider>;
}

/** A contribuição do exemplo no cartão do produto. */
export const SlotDoExemplo: ComponenteDeSlot = ({ dados }) => <span>{`Extra:${String(dados['id'])}`}</span>;
