// Store da sessão (F4-T01.a; D-47, D-72; plano §4.2 e §4.5). Criada pela raiz de composição da sessão, ao entrar numa
// empresa e loja, e descartada com ela: a conta, o contexto (empresa e loja) e o ator, com as permissões efetivas.
// Store *vanilla* do Zustand: sem React aqui; os componentes a leem por `useSessao` (`ProvedorDaSessao.tsx`).
// O ator muda sem trocar a sessão quando as permissões do membro mudarem (F6, listener de `Membros`).
// Os recursos do plano (F4-T08.a; D-59) vêm da assinatura da empresa a partir da F6; até lá, os do plano interno.
// Os limites do plano e o uso atual (F14-T03.b; D-102) dão o "N de M" dos cadastros com limite: o uso chega pelo
// listener do `Uso/atual`, que a sessão só liga quando o plano tem limite de cadastro.
import { createStore, type StoreApi } from 'zustand/vanilla';

import { acessaLoja, podeNaLoja } from '../../aplicacao/participacoes';
import type { ContaLogada } from '../../aplicacao/autenticacao';
import type { ContextoDaSessao } from '../../aplicacao/portas';
import type { AcaoDef, Ator } from '../../acesso/acesso';
import type { Registro } from '../../registros/registro';
import { PLANO_INTERNO, temRecurso, type Limites, type Recursos } from '../../assinatura/assinatura';
import type { AvisoDaSituacao } from '../../assinatura/situacao';

export interface EstadoDaSessao {
  readonly conta: ContaLogada;
  readonly contexto: ContextoDaSessao;
  readonly ator: Ator;
  /** As ações declaradas pela plataforma e pelos módulos ativos (`app/modulos.ts`, F4-T08.c). */
  readonly acoes: Registro<AcaoDef>;
  /** Recursos ligados no plano da empresa. */
  readonly recursos: Recursos;
  /** Limites do plano da empresa (`null` ou ausente: sem limite). */
  readonly limites: Limites;
  /**
   * O `Uso/atual` da empresa, como o listener entregou (F14-T03.b); `null` enquanto não chegou, quando o plano não tem
   * limite de cadastro, sem permissão para lê-lo ou depois de uma falha.
   */
  readonly usoDoPlano: Readonly<Record<string, unknown>> | null;
  /** Avisos da situação da empresa ou da loja (ex.: `empresa.testeVencido`, D-83). */
  readonly avisos: readonly AvisoDaSituacao[];
  /** Sessão em modo somente leitura (empresa suspensa ou loja encerrada). */
  readonly soLeitura: boolean;
  /** Troca o ator (permissões atualizadas), sem trocar a sessão. */
  readonly atualizarAtor: (ator: Ator) => void;
  /** Troca a situação da empresa e da loja (F15-T05.d, AF-66), sem trocar a sessão; igual à atual, nada muda. */
  readonly atualizarSituacao: (nova: Pick<EstadoDaSessao, 'avisos' | 'soLeitura'>) => void;
  /** Recebe o `Uso/atual` lido (ou `null`, depois de uma falha). */
  readonly receberUso: (uso: Readonly<Record<string, unknown>> | null) => void;
}

export type StoreDaSessao = StoreApi<EstadoDaSessao>;

export function criarStoreDaSessao(
  conta: ContaLogada,
  contexto: ContextoDaSessao,
  ator: Ator,
  acoes: Registro<AcaoDef>,
  recursos: Recursos = PLANO_INTERNO.recursos,
  opcoes: {
    readonly avisos?: readonly AvisoDaSituacao[];
    readonly soLeitura?: boolean;
    readonly limites?: Limites;
  } = {},
): StoreDaSessao {
  if (conta.uid !== contexto.uid) throw new Error(`Sessão de ${contexto.uid} aberta para a conta ${conta.uid}`);
  return createStore<EstadoDaSessao>()((set) => ({
    conta,
    contexto,
    ator,
    acoes,
    recursos,
    limites: opcoes.limites ?? PLANO_INTERNO.limites,
    usoDoPlano: null,
    avisos: opcoes.avisos ?? [],
    soLeitura: opcoes.soLeitura ?? false,
    atualizarAtor: (novo) => set({ ator: novo }),
    atualizarSituacao: ({ avisos, soLeitura }) =>
      set((atual) =>
        atual.soLeitura === soLeitura && atual.avisos.join() === avisos.join() ? atual : { avisos, soLeitura },
      ),
    receberUso: (uso) => set({ usoDoPlano: uso }),
  }));
}

/** Seletores: o código pergunta "pode fazer esta ação?" (D-47), nunca "qual é o papel?". */
export const podeNaSessao =
  (acaoId: string) =>
  (estado: EstadoDaSessao): boolean =>
    podeNaLoja(estado.ator, acaoId, estado.contexto.lojaId, estado.acoes);

export const acessaALojaDaSessao = (estado: EstadoDaSessao): boolean => acessaLoja(estado.ator, estado.contexto.lojaId);

/** Recurso do plano ligado? Também uma pergunta, nunca "qual é o plano?" (D-59). */
export const temRecursoNaSessao =
  (recurso: string) =>
  (estado: EstadoDaSessao): boolean =>
    temRecurso(estado, recurso);

/** O limite do plano para um cadastro, ou `null` sem limite (F14-T03.b). */
export const limiteNaSessao =
  (recurso: string) =>
  (estado: EstadoDaSessao): number | null => {
    const limite = estado.limites[recurso];
    return typeof limite === 'number' ? limite : null;
  };

/** O uso atual de um cadastro, ou `null` enquanto o `Uso/atual` não foi lido (F14-T03.b). Campo sem número conta 0. */
export const usoNaSessao =
  (recurso: string) =>
  (estado: EstadoDaSessao): number | null => {
    if (!estado.usoDoPlano) return null;
    const uso = estado.usoDoPlano[recurso];
    return typeof uso === 'number' ? uso : 0;
  };
