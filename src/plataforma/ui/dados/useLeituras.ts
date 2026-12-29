// As leituras de uma tela de gestão (F14-T05, AF-51): cada leitura que chegou entra, a que falhou mantém o que já havia,
// e a primeira que falhou dá o motivo, que a tela mostra com "Tentar de novo" (AvisoDeFalha) no lugar da lista vazia,
// que fazia a falha parecer "não há nada". As leituras devolvem `Result` e nunca rejeitam.
import { useCallback, useEffect, useState } from 'react';

import type { Result } from '../../dominio/erros';
import { mensagemDoErro } from '../../i18n/erros';

/** Uma leitura por campo dos dados da tela. */
export type Leituras<T> = { readonly [K in keyof T]: Result<T[K]> };

export interface EstadoDasLeituras<T> {
  readonly dados: T;
  /** O motivo da primeira leitura que falhou, já em texto; `null` quando todas chegaram. */
  readonly erro: string | null;
  /** Enquanto lê: na primeira carga e em cada `recarregar`. */
  readonly carregando: boolean;
  /** Quando a última leitura chegou (a validade dos convites conta a partir daqui). */
  readonly lidasEm: Date;
  readonly recarregar: () => Promise<void>;
}

/** Junta as leituras aos dados anteriores: o campo que falhou fica como estava. */
export function juntarLeituras<T extends object>(
  anteriores: T,
  lidas: Leituras<T>,
): { readonly dados: T; readonly erro: string | null } {
  const dados = { ...anteriores };
  let erro: string | null = null;
  for (const campo of Object.keys(lidas) as (keyof T)[]) {
    const lida = lidas[campo];
    if (lida.ok) dados[campo] = lida.valor;
    else erro ??= mensagemDoErro(lida.erro);
  }
  return { dados, erro };
}

const depoisDe = <T extends object>(anteriores: T, lidas: Leituras<T>) => ({
  ...juntarLeituras(anteriores, lidas),
  lidasEm: new Date(),
});

/** `ler` deve ser estável (`useCallback`): uma função nova lê de novo. */
export function useLeituras<T extends object>(ler: () => Promise<Leituras<T>>, iniciais: T): EstadoDasLeituras<T> {
  const [estado, setEstado] = useState(() => ({ dados: iniciais, erro: null as string | null, lidasEm: new Date() }));
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    setCarregando(true);
    try {
      const lidas = await ler();
      setEstado((anterior) => depoisDe(anterior.dados, lidas));
    } finally {
      setCarregando(false);
    }
  }, [ler]);

  useEffect(() => {
    let ativo = true;
    void ler().then((lidas) => {
      if (!ativo) return;
      setEstado((anterior) => depoisDe(anterior.dados, lidas));
      setCarregando(false);
    });
    return () => {
      ativo = false;
    };
  }, [ler]);

  return { ...estado, carregando, recarregar };
}
