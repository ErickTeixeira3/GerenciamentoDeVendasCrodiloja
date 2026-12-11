// Ação assíncrona com trava (F5-T02.c): enquanto a ação roda, `executando` é `true` e uma nova chamada é ignorada (o
// duplo toque não grava duas vezes; M1, M10). A trava é por referência, então vale também para dois cliques no mesmo
// quadro, antes de o React redesenhar. O erro da ação é repassado a quem chamou, com a trava já solta.
import { useCallback, useEffect, useRef, useState } from 'react';

export interface AcaoAssincrona<A extends readonly unknown[], R> {
  /** Roda a ação; se outra chamada ainda estiver rodando, não faz nada e devolve `undefined`. */
  readonly executar: (...argumentos: A) => Promise<R | undefined>;
  readonly executando: boolean;
}

export function useAsyncAction<A extends readonly unknown[], R>(
  acao: (...argumentos: A) => Promise<R>,
): AcaoAssincrona<A, R> {
  const [executando, setExecutando] = useState(false);
  const travada = useRef(false);
  const atual = useRef(acao);
  useEffect(() => {
    atual.current = acao;
  });

  const executar = useCallback(async (...argumentos: A): Promise<R | undefined> => {
    if (travada.current) return undefined;
    travada.current = true;
    setExecutando(true);
    try {
      return await atual.current(...argumentos);
    } finally {
      travada.current = false;
      setExecutando(false);
    }
  }, []);

  return { executar, executando };
}
