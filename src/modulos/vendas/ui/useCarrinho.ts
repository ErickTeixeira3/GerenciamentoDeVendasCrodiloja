// Uma parte do rascunho do carrinho como `[valor, alterar]`, no lugar dos `useState` do PDV (F4-T01.d).
import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { RascunhoDoCarrinho, StoreDoCarrinho } from './carrinho';

type Editavel = Exclude<keyof RascunhoDoCarrinho, 'versao'>;

export function useParteDoCarrinho<K extends Editavel>(
  carrinho: StoreDoCarrinho,
  parte: K,
): readonly [RascunhoDoCarrinho[K], (atualizacao: Parameters<StoreDoCarrinho['alterar']>[1]) => void] {
  const valor = useStore(carrinho, (r) => r[parte]);
  const alterar = useCallback(
    (atualizacao: Parameters<StoreDoCarrinho['alterar']>[1]) => carrinho.alterar(parte, atualizacao as never),
    [carrinho, parte],
  );
  return [valor, alterar] as const;
}
