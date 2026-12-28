// Os alertas da sessão (F14-T02.c; D-61, D-63, D-103; plano §4.8): as fontes montadas na raiz de composição, que uma
// extensão registra, rodam sobre as coleções da sessão quando `Configuracoes/alertas` as liga; a faixa de avisos do
// shell (`BannersDoShell`, a `CentralDeAvisos` do §4.2) os mostra. Hoje nenhuma fonte está registrada: sem fonte, a
// configuração não é lida e nada é avaliado, e a sessão não lê nada a mais (§10).
import { useEffect, useState } from 'react';

import { avaliarAlertas, fontesLigadas, type Alerta, type FonteDeAlerta } from '@plataforma/alertas/alertas';
import type { AoFalhar } from '@plataforma/infra/leitura';
import type { Registro } from '@plataforma/registros/registro';
import type { StoreDeColecao } from '@plataforma/ui/dados/storeDeColecao';

import type { ColecoesDaSessao } from './colecoesDaSessao';

type ValorDa<S> = S extends StoreDeColecao<infer T> ? T : never;

/** As entidades das coleções da sessão, como as telas as leem. */
export type ValoresDasColecoes = { readonly [K in keyof ColecoesDaSessao]: ValorDa<ColecoesDaSessao[K]> };

/** O que cada fonte recebe para avaliar. */
export interface ContextoDosAlertas {
  /** O dia de hoje no fuso da loja (`AAAA-MM-DD`). */
  readonly hoje: string;
  /** O documento `Configuracoes/alertas`: os parâmetros de cada fonte (ex.: `validade.diasAntecedencia`). */
  readonly configuracao: Readonly<Record<string, unknown>>;
  readonly colecoes: ValoresDasColecoes;
}

export type FontesDeAlerta = Registro<FonteDeAlerta<ContextoDosAlertas>>;

/** A parte da sessão que os alertas usam (a raiz de composição a monta). */
export interface AlertasDaSessao {
  readonly fontes: FontesDeAlerta;
  /** Ouve `Configuracoes/alertas` (ausente = `null`); devolve o cancelamento. */
  readonly ouvirConfiguracao: (
    aoMudar: (configuracao: Readonly<Record<string, unknown>> | null) => void,
    aoFalhar: AoFalhar,
  ) => () => void;
  readonly hoje: () => string;
  readonly temRecurso: (recurso: string) => boolean;
}

/**
 * Avalia as fontes a cada mudança da configuração ou de uma coleção e avisa só quando a lista muda. Sem fonte
 * registrada, não ouve nada. Devolve o cancelamento.
 */
export function observarAlertas(
  alertas: AlertasDaSessao,
  colecoes: ColecoesDaSessao,
  aoMudar: (alertas: readonly Alerta[]) => void,
  aoFalhar: AoFalhar,
): () => void {
  if (alertas.fontes.entradas().length === 0) return () => undefined;
  let configuracao: Readonly<Record<string, unknown>> | null = null;
  let ultimo = '[]';
  const avaliar = () => {
    if (configuracao === null) return;
    const valores = Object.fromEntries(
      Object.entries(colecoes).map(([nome, store]) => [nome, (store as StoreDeColecao<unknown>).getState().valor]),
    ) as unknown as ValoresDasColecoes;
    const novos = avaliarAlertas(
      alertas.fontes,
      fontesLigadas(configuracao),
      { hoje: alertas.hoje(), configuracao, colecoes: valores },
      alertas.temRecurso,
    );
    const chave = JSON.stringify(novos);
    if (chave === ultimo) return;
    ultimo = chave;
    aoMudar(novos);
  };
  const pararConfiguracao = alertas.ouvirConfiguracao((c) => {
    configuracao = c ?? {};
    avaliar();
  }, aoFalhar);
  const pararColecoes = Object.values(colecoes).map((store) => (store as StoreDeColecao<unknown>).subscribe(avaliar));
  return () => {
    pararConfiguracao();
    pararColecoes.forEach((parar) => parar());
  };
}

const SEM_ALERTAS: readonly Alerta[] = Object.freeze([]);

/** Os alertas das fontes ligadas, para a faixa de avisos do shell. */
export function useAlertasDaSessao(sessao: {
  readonly alertas: AlertasDaSessao;
  readonly colecoes: ColecoesDaSessao;
}): readonly Alerta[] {
  const [alertas, setAlertas] = useState<readonly Alerta[]>(SEM_ALERTAS);
  useEffect(() => {
    return observarAlertas(sessao.alertas, sessao.colecoes, setAlertas, (erro) =>
      console.error('Erro ao escutar a configuração dos alertas:', erro.causa ?? erro),
    );
  }, [sessao.alertas, sessao.colecoes]);
  return alertas;
}
