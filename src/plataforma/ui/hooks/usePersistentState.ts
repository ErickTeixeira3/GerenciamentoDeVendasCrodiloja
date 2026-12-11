// Estado guardado no aparelho (F5-T02.c), nas chaves da sessão (conta, empresa e loja; AGENTS.md §2.13): filtros e
// preferências de uma tela. Lê uma vez ao montar (e de novo se a sessão, a área ou o nome mudarem) e grava a cada
// mudança. Um valor guardado que não passa em `validar` (corrompido ou de outra versão, M15) vale como `inicial`.
// Sem sessão (`null`), o estado só vive na tela.
import { useCallback, useEffect, useRef, useState } from 'react';

import type { ArmazenamentoDaSessao } from '../../aplicacao/armazenamentoLocal';

type Atualizacao<T> = T | ((anterior: T) => T);

interface Lido<T> {
  readonly armazenamento: ArmazenamentoDaSessao | null;
  readonly chave: string;
  readonly valor: T;
}

export function usePersistentState<T>(
  armazenamento: ArmazenamentoDaSessao | null,
  area: string,
  nome: string,
  inicial: T,
  validar: (valor: unknown) => valor is T,
): readonly [T, (atualizacao: Atualizacao<T>) => void] {
  const chave = `${area}:${nome}`;
  const ler = (): Lido<T> => ({
    armazenamento,
    chave,
    valor: armazenamento?.lerJson(area, nome, validar) ?? inicial,
  });
  const [lido, setLido] = useState(ler);
  let atual = lido;
  if (lido.armazenamento !== armazenamento || lido.chave !== chave) {
    atual = ler();
    setLido(atual);
  }

  const ultimo = useRef(atual);
  useEffect(() => {
    ultimo.current = atual;
  });

  const atualizar = useCallback(
    (atualizacao: Atualizacao<T>) => {
      const anterior = ultimo.current;
      const valor =
        typeof atualizacao === 'function' ? (atualizacao as (anterior: T) => T)(anterior.valor) : atualizacao;
      anterior.armazenamento?.gravarJson(area, nome, valor);
      const novo = { ...anterior, valor };
      ultimo.current = novo;
      setLido(novo);
    },
    [area, nome],
  );

  return [atual.valor, atualizar] as const;
}
