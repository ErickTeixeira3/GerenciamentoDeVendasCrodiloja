// Uma parte do rascunho do carrinho como `[valor, alterar]`, no lugar dos `useState` do PDV (F4-T01.d; tipada na
// F5-T03.b2: o `alterar` recebe o valor ou a função da própria parte).
import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { Atualizacao, ParteEditavel, RascunhoDoCarrinho, StoreDoCarrinho } from './carrinho';

export function useParteDoCarrinho<K extends ParteEditavel>(
  carrinho: StoreDoCarrinho,
  parte: K,
): readonly [RascunhoDoCarrinho[K], (atualizacao: Atualizacao<RascunhoDoCarrinho[K]>) => void] {
  const valor = useStore(carrinho, (r) => r[parte]);
  const alterar = useCallback(
    (atualizacao: Atualizacao<RascunhoDoCarrinho[K]>) => carrinho.alterar(parte, atualizacao),
    [carrinho, parte],
  );
  return [valor, alterar] as const;
}
