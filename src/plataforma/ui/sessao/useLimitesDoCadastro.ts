// Os limites do plano num formulário de cadastro (F14-T03.c; AF-28; D-59, D-102; plano §4.6, passos 1 e 5): para cada
// recurso que o cadastro consome e que o plano limita, o limite e o uso atual da sessão, para a tela mostrar "N de M"
// antes de salvar. Com algum limite, o formulário só salva com conexão e cabendo. Sem limite (o plano `interno`) ou sem
// a sessão montada (testes isolados de tela), nada muda: a lista vem vazia e salvar é livre.
import { useContext, useMemo } from 'react';
import { useStore } from 'zustand';

import type { NomeDoLimite } from '../../assinatura/assinatura';
import { useOnline } from '../hooks/useOnline';
import { ContextoDaStoreDaSessao } from './contexto';
import type { EstadoDaSessao, StoreDaSessao } from './store';

export interface LimiteDoCadastro {
  readonly recurso: NomeDoLimite;
  readonly limite: number;
  /** O uso atual, ou `null` enquanto o `Uso/atual` não chegou: a conferência no servidor decide ao salvar. */
  readonly uso: number | null;
  /** Cabe mais o acréscimo? Com o uso desconhecido, conta que cabe. */
  readonly cabe: boolean;
}

export interface LimitesDoCadastro {
  /** Só os recursos que o plano limita. */
  readonly limites: readonly LimiteDoCadastro[];
  /** Há limite e o aparelho está sem conexão. */
  readonly semConexao: boolean;
  /** Sem limite, sempre; com limite, só com conexão e cabendo em todos. */
  readonly podeSalvar: boolean;
}

const SEM_SESSAO = { getState: () => null, subscribe: () => () => undefined } as unknown as StoreDaSessao;
const SEM_LIMITES = {};

/**
 * Os limites dos `recursos` que o cadastro consome (`acrescimo` de cada, padrão 1). Um recurso que o cadastro não
 * consome desta vez (por exemplo, a foto de um produto que já tinha foto) fica fora da lista.
 */
export function useLimitesDoCadastro(recursos: readonly NomeDoLimite[], acrescimo = 1): LimitesDoCadastro {
  const store = useContext(ContextoDaStoreDaSessao) ?? SEM_SESSAO;
  const limitesDoPlano = useStore(store, (s: EstadoDaSessao | null) => s?.limites ?? SEM_LIMITES);
  const uso = useStore(store, (s: EstadoDaSessao | null) => s?.usoDoPlano ?? null);
  const online = useOnline();
  const chave = recursos.join(',');
  return useMemo(() => {
    const limites = chave
      .split(',')
      .filter(Boolean)
      .flatMap((nome): LimiteDoCadastro[] => {
        const recurso = nome as NomeDoLimite;
        const limite = (limitesDoPlano as Readonly<Record<string, unknown>>)[recurso];
        if (typeof limite !== 'number') return [];
        const valor = uso ? uso[recurso] : undefined;
        const usoAtual = uso ? (typeof valor === 'number' ? valor : 0) : null;
        return [{ recurso, limite, uso: usoAtual, cabe: usoAtual === null || usoAtual + acrescimo <= limite }];
      });
    const semConexao = limites.length > 0 && !online;
    return { limites, semConexao, podeSalvar: !semConexao && limites.every((l) => l.cabe) };
  }, [chave, limitesDoPlano, uso, online, acrescimo]);
}
