// Fila de vendas gravadas localmente aguardando confirmação do servidor ou recusadas (F9-T05; DoD-18).
// Guardada em `pdv:{uid}:{empresa}:{loja}:pendentes` para sobreviver a recarregamentos offline e permitir restaurar no carrinho.
import { createStore, type StoreApi } from 'zustand/vanilla';

import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import type { Centavos } from '@plataforma/dominio/dinheiro';
import { comoErroApp, type ErroApp } from '@plataforma/dominio/erros';
import { t } from '@plataforma/i18n/t';
import { confirmDialog } from '@plataforma/ui/confirmacao/confirmar';
import { ehRascunhoDoCarrinho, type RascunhoDoCarrinho, type StoreDoCarrinho } from './carrinho';

export interface VendaPendenteSync {
  readonly id: string;
  readonly rascunho: RascunhoDoCarrinho;
  readonly totalCentavos: Centavos;
  readonly criadaEmMs: number;
}

export interface VendaRejeitadaSync extends VendaPendenteSync {
  readonly codigoErro: string;
}

export interface EstadoDasVendasPendentes {
  readonly versao: 1;
  readonly pendentes: readonly VendaPendenteSync[];
  readonly rejeitadas: readonly VendaRejeitadaSync[];
}

export interface StoreDeVendasPendentes extends StoreApi<EstadoDasVendasPendentes> {
  readonly adicionarPendente: (item: VendaPendenteSync) => void;
  readonly confirmarPendente: (id: string) => void;
  readonly rejeitarPendente: (id: string, codigoErro: string) => void;
  readonly removerRejeitada: (id: string) => void;
}

export const VENDAS_PENDENTES_CHAVE = { area: 'pdv', nome: 'pendentes' } as const;
const ESTADO_VAZIO: EstadoDasVendasPendentes = { versao: 1, pendentes: [], rejeitadas: [] };

const ehObjeto = (v: unknown): v is Readonly<Record<string, unknown>> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function ehPendente(v: unknown): v is VendaPendenteSync {
  return (
    ehObjeto(v) &&
    typeof v['id'] === 'string' &&
    ehRascunhoDoCarrinho(v['rascunho']) &&
    typeof v['totalCentavos'] === 'number' &&
    Number.isInteger(v['totalCentavos']) &&
    typeof v['criadaEmMs'] === 'number' &&
    Number.isFinite(v['criadaEmMs'])
  );
}

function ehRejeitada(v: unknown): v is VendaRejeitadaSync {
  return ehPendente(v) && ehObjeto(v) && typeof v['codigoErro'] === 'string';
}

export function ehEstadoDasVendasPendentes(v: unknown): v is EstadoDasVendasPendentes {
  return (
    ehObjeto(v) &&
    v['versao'] === 1 &&
    Array.isArray(v['pendentes']) &&
    v['pendentes'].every(ehPendente) &&
    Array.isArray(v['rejeitadas']) &&
    v['rejeitadas'].every(ehRejeitada)
  );
}

export function criarStoreDeVendasPendentes(armazenamento: ArmazenamentoDaSessao): StoreDeVendasPendentes {
  const inicial = armazenamento.lerJson(
    VENDAS_PENDENTES_CHAVE.area,
    VENDAS_PENDENTES_CHAVE.nome,
    ehEstadoDasVendasPendentes,
  );
  const store = createStore<EstadoDasVendasPendentes>()(() => inicial ?? ESTADO_VAZIO);
  const gravar = (proximo: EstadoDasVendasPendentes) => {
    store.setState(proximo);
    armazenamento.gravarJson(VENDAS_PENDENTES_CHAVE.area, VENDAS_PENDENTES_CHAVE.nome, proximo);
  };

  return Object.assign(store, {
    adicionarPendente(item: VendaPendenteSync) {
      const atual = store.getState();
      if (atual.pendentes.some((p) => p.id === item.id)) return;
      gravar({ ...atual, pendentes: [...atual.pendentes, item] });
    },
    confirmarPendente(id: string) {
      const atual = store.getState();
      const pendentes = atual.pendentes.filter((p) => p.id !== id);
      if (pendentes.length === atual.pendentes.length) return;
      gravar({ ...atual, pendentes });
    },
    rejeitarPendente(id: string, codigoErro: string) {
      const atual = store.getState();
      const alvo = atual.pendentes.find((p) => p.id === id);
      if (!alvo) return;
      const pendentes = atual.pendentes.filter((p) => p.id !== id);
      const rejeitadas = [...atual.rejeitadas.filter((r) => r.id !== id), { ...alvo, codigoErro }];
      gravar({ ...atual, pendentes, rejeitadas });
    },
    removerRejeitada(id: string) {
      const atual = store.getState();
      const rejeitadas = atual.rejeitadas.filter((r) => r.id !== id);
      if (rejeitadas.length === atual.rejeitadas.length) return;
      gravar({ ...atual, rejeitadas });
    },
  });
}

/**
 * Repõe o rascunho de uma venda recusada no carrinho atual da sessão, com o id da venda dele (F13-T05, AF-27): enviar
 * de novo usa o mesmo id e não cria outra venda.
 */
export function restaurarRascunhoNoCarrinho(
  carrinho: Pick<StoreDoCarrinho, 'restaurar'>,
  rascunho: RascunhoDoCarrinho,
): void {
  carrinho.restaurar(rascunho);
}

/**
 * "Restaurar no carrinho": repõe a venda recusada e a tira das recusadas. Com itens no carrinho, pergunta antes de
 * trocá-los; sem a confirmação, nada muda, e a venda continua entre as recusadas (F15-T05.b, AF-68). Devolve se repôs.
 */
export async function restaurarVendaRecusada(
  carrinho: Pick<StoreDoCarrinho, 'restaurar' | 'getState'>,
  pendentes: Pick<StoreDeVendasPendentes, 'removerRejeitada'>,
  recusada: VendaRejeitadaSync,
): Promise<boolean> {
  if (carrinho.getState().itens.length > 0) {
    const substituir = await confirmDialog({
      title: t('shell.offline.substituirTitulo'),
      message: t('shell.offline.substituirMensagem'),
      confirmText: t('shell.offline.substituirConfirmar'),
      cancelText: t('shell.offline.substituirCancelar'),
    });
    if (!substituir) return false;
  }
  restaurarRascunhoNoCarrinho(carrinho, recusada.rascunho);
  pendentes.removerRejeitada(recusada.id);
  return true;
}

// ——— Reconciliação depois de recarregar (F11-T03; AF-03, DoD-18; plano §4.6, passo 7) ———
// A confirmação de cada venda vem da promessa `noServidor`, que some ao recarregar a página: as pendentes guardadas no
// aparelho ficavam presas. Ao abrir a sessão, as herdadas são conferidas depois de os envios do aparelho terminarem
// (o Firestore reenvia sozinho o que ficou no cache): a venda que existe no banco foi confirmada; a que não existe foi
// recusada (ou se perdeu com o cache) e vai para as recusadas, com o rascunho guardado e o erro registrado.

/** O código da venda que não chegou ao banco depois de recarregar. */
export const VENDA_NAO_CONFIRMADA = 'venda.naoConfirmada';

export interface ConferenciaDasPendentes {
  /** Espera os envios pendentes do aparelho; `false` se não terminaram no prazo (sem rede, por exemplo). */
  readonly esperarEnvios: (prazoMs: number) => Promise<boolean>;
  /** A venda existe no banco? Chamada só depois de os envios terminarem. */
  readonly existe: (id: string) => Promise<boolean>;
}

export interface OpcoesDaReconciliacao {
  readonly prazoMs?: number;
  /** Pausa entre as tentativas quando a leitura falha. */
  readonly esperar?: (ms: number) => Promise<void>;
  /** A leitura que falhou por outro motivo que não a falta de rede (F14-T05): para o registro; a conferência segue. */
  readonly aoFalhar?: (erro: ErroApp) => void;
}

const PRAZO_DA_CONFERENCIA_MS = 60_000;
const PAUSA_ENTRE_TENTATIVAS_MS = 15_000;
const esperarMs = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

/**
 * Confere as pendentes `herdadas` (as que vieram do aparelho ao abrir a sessão), até resolver todas; `aoRecusar`
 * recebe cada recusada. Devolve a função que para a conferência (a sessão fechou).
 */
export function reconciliarVendasPendentes(
  store: StoreDeVendasPendentes,
  herdadas: readonly string[],
  conferencia: ConferenciaDasPendentes,
  aoRecusar: (id: string) => void,
  opcoes: OpcoesDaReconciliacao = {},
): () => void {
  const { prazoMs = PRAZO_DA_CONFERENCIA_MS, esperar = esperarMs, aoFalhar } = opcoes;
  let ativa = true;
  const aConferir = new Set(herdadas);
  const pendente = (id: string) => store.getState().pendentes.some((p) => p.id === id);

  const conferir = async (id: string) => {
    const existe = pendente(id) ? await conferencia.existe(id) : null;
    if (!ativa) return;
    aConferir.delete(id);
    if (existe === null || !pendente(id)) return;
    if (existe) {
      store.confirmarPendente(id);
      return;
    }
    store.rejeitarPendente(id, VENDA_NAO_CONFIRMADA);
    aoRecusar(id);
  };

  const rodar = async () => {
    while (ativa && aConferir.size > 0) {
      if (!(await conferencia.esperarEnvios(prazoMs)) || !ativa) continue;
      try {
        for (const id of aConferir) if (ativa) await conferir(id);
      } catch (causa) {
        // Sem rede, só espera e tenta de novo; outra falha (acesso negado, cota) também vai para o registro (F14-T05).
        const erro = comoErroApp(causa);
        if (erro.codigo !== 'rede.indisponivel') aoFalhar?.(erro);
        if (ativa) await esperar(PAUSA_ENTRE_TENTATIVAS_MS);
      }
    }
  };
  void rodar();
  return () => {
    ativa = false;
  };
}
