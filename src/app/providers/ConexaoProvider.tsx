// Fornece o estado de conexão do aparelho e alerta de desvio do relógio (F4-T03.e, F9-T05).
import { type ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { conferirDesvioDeRelogio, type ResultadoDesvioRelogio } from '@plataforma/infra/sync/desvioDeRelogio';
import { ContextoDaConexao } from './conexao';

const assinar = (avisar: () => void) => {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
};

const ESTADO_INICIAL: ResultadoDesvioRelogio = { desajustado: false, desvioMs: 0 };

export function ConexaoProvider({ children }: { readonly children: ReactNode }) {
  const online = useSyncExternalStore(assinar, () => navigator.onLine);
  const [desvio, setDesvio] = useState<ResultadoDesvioRelogio>(ESTADO_INICIAL);

  useEffect(() => {
    if (!online || typeof fetch !== 'function') return;
    let ativo = true;
    void conferirDesvioDeRelogio().then((res) => {
      if (ativo) setDesvio(res);
    });
    return () => {
      ativo = false;
    };
  }, [online]);

  const valor = useMemo(
    () => ({ online, relogioDesajustado: desvio.desajustado, desvioMs: desvio.desvioMs }),
    [online, desvio],
  );
  return <ContextoDaConexao value={valor}>{children}</ContextoDaConexao>;
}
