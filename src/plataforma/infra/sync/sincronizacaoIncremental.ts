// Sincronização incremental de catálogo e configurações sobre cache persistente (F9-T01; plano §4.6 e §10, DoD-17):
// - Carga fria (sem marca local): ouve a coleção inteira e registra `ultimaSyncMs`.
// - Carga quente: emite o cache persistente na hora (0 leituras), abre listener delta (`atualizadoEm > ultimaSync − 5min`)
//   e confere a contagem com `count()` (1 leitura); se divergir, ressincroniza a coleção inteira.
import type { ArmazenamentoDaSessao } from '../../aplicacao/armazenamentoLocal';
import type { Relogio } from '../../aplicacao/portas';
import { dataDoInstante } from '../../dominio/datas';
import type { AoFalhar, DocumentoLido, Leitor, OrdemDaLeitura } from '../leitura';
import { ordenarDocumentos } from '../leituraConsultas';

export const MARGEM_SYNC_MS = 5 * 60 * 1000;
const AREA_SYNC = 'sync';

interface RegistroDeSync {
  readonly ultimaSyncMs: number;
}

const ehRegistroDeSync = (valor: unknown): valor is RegistroDeSync =>
  typeof valor === 'object' &&
  valor !== null &&
  'ultimaSyncMs' in valor &&
  typeof (valor as RegistroDeSync).ultimaSyncMs === 'number' &&
  Number.isFinite((valor as RegistroDeSync).ultimaSyncMs) &&
  (valor as RegistroDeSync).ultimaSyncMs > 0;

const nomeChaveSync = (chave: string): string => chave.replace(/[^a-zA-Z0-9_-]/g, '_');

function instanteEmMs(valor: unknown): number | null {
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor.getTime();
  return dataDoInstante(valor)?.getTime() ?? null;
}

function maiorAtualizadoEm(docs: readonly DocumentoLido[], fallbackMs: number): number {
  let maior = 0;
  for (const d of docs) {
    const ms = instanteEmMs(d.dados['atualizadoEm']) ?? instanteEmMs(d.dados['criadoEm']);
    if (ms !== null && ms > maior) maior = ms;
  }
  return maior > 0 ? maior : fallbackMs;
}

export interface OpcoesSyncIncremental {
  readonly leitor: Leitor;
  readonly armazenamento: ArmazenamentoDaSessao;
  readonly relogio: Relogio;
  readonly chave: string;
  readonly ordem?: OrdemDaLeitura | null;
  readonly margemMs?: number;
}

export function ouvirColecaoIncremental(
  opcoes: OpcoesSyncIncremental,
  aoMudar: (documentos: readonly DocumentoLido[]) => void,
  aoFalhar: AoFalhar,
): () => void {
  const { leitor, armazenamento, relogio, chave, ordem = null, margemMs = MARGEM_SYNC_MS } = opcoes;
  const nome = nomeChaveSync(chave);
  const salvo = armazenamento.lerJson(AREA_SYNC, nome, ehRegistroDeSync);

  if (!salvo) {
    return leitor.ouvirColecao(
      chave,
      ordem,
      (docs) => {
        const ms = maiorAtualizadoEm(docs, relogio.agora().getTime());
        armazenamento.gravarJson(AREA_SYNC, nome, { ultimaSyncMs: ms });
        aoMudar(docs);
      },
      aoFalhar,
    );
  }

  let ativo = true;
  let ultimaConhecida = salvo.ultimaSyncMs;
  const mapa = new Map<string, DocumentoLido>();
  const emitir = () => {
    if (!ativo) return;
    aoMudar(ordenarDocumentos([...mapa.values()], ordem));
  };

  const cachePromessa = leitor
    .lerColecaoDoCache(chave)
    .then((doCache) => {
      if (!ativo) return;
      for (const d of doCache) if (!mapa.has(d.id)) mapa.set(d.id, d);
      emitir();
    })
    .catch(() => undefined);

  const desde = new Date(Math.max(0, salvo.ultimaSyncMs - margemMs));
  const cancelarDelta = leitor.ouvirColecaoComFiltros(
    chave,
    [{ campo: 'atualizadoEm', op: '>', valor: desde }],
    null,
    (alterados) => {
      if (!ativo || alterados.length === 0) return;
      for (const d of alterados) mapa.set(d.id, d);
      ultimaConhecida = maiorAtualizadoEm(alterados, Math.max(ultimaConhecida, relogio.agora().getTime()));
      armazenamento.gravarJson(AREA_SYNC, nome, { ultimaSyncMs: ultimaConhecida });
      emitir();
    },
    aoFalhar,
  );

  void Promise.all([cachePromessa, leitor.contarColecao(chave)])
    .then(async ([, totalServidor]) => {
      if (!ativo || totalServidor === mapa.size) return;
      const todos = await leitor.consultarColecao(chave, [], ordem);
      if (!ativo) return;
      mapa.clear();
      for (const d of todos) mapa.set(d.id, d);
      emitir();
      const ms = maiorAtualizadoEm(todos, relogio.agora().getTime());
      armazenamento.gravarJson(AREA_SYNC, nome, { ultimaSyncMs: ms });
    })
    .catch(() => undefined);

  return () => {
    ativo = false;
    cancelarDelta();
  };
}
