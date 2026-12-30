// Sincronização incremental de catálogo e configurações sobre cache persistente (F9-T01, F11-T05; plano §4.6 e §10,
// DoD-17):
// - Carga fria (sem marca local): ouve a coleção inteira e registra `ultimaSyncMs`.
// - Carga quente: a lista vem do cache do aparelho (`ouvirColecaoNoCache`, 0 leituras). Ela mostra na hora o que o
//   próprio aparelho cria, edita ou exclui, também sem rede, e o que o delta traz do servidor para o cache (AF-06). O
//   delta (`atualizadoEm > ultimaSync − 5min`) é a leitura no servidor. Quando ele fica em dia com o servidor, a contagem
//   é conferida com `count()` (1 leitura): só se o cache ainda divergir, a coleção inteira é relida, o que também
//   atualiza o cache. Os erros dessa conferência vão para o `ErrosApp` (`registrarErro`), sem parar a tela; a rede que
//   caiu no meio não é erro: a conferência é refeita na próxima vez em que o delta ficar em dia (F15-T05.c).
import type { ArmazenamentoDaSessao } from '../../aplicacao/armazenamentoLocal';
import type { Relogio } from '../../aplicacao/portas';
import { dataDoInstante } from '../../dominio/datas';
import { comoErroApp } from '../../dominio/erros';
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
  /** Erro da conferência da contagem ou da releitura, que não para a tela (F11-T05): vai para o `ErrosApp`. */
  readonly registrarErro?: (erro: unknown) => void;
}

export function ouvirColecaoIncremental(
  opcoes: OpcoesSyncIncremental,
  aoMudar: (documentos: readonly DocumentoLido[]) => void,
  aoFalhar: AoFalhar,
): () => void {
  const { leitor, armazenamento, relogio, chave, ordem = null, margemMs = MARGEM_SYNC_MS, registrarErro } = opcoes;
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
  let noAparelho: number | null = null;
  let conferida = false;
  const gravarMarca = (ms: number) => armazenamento.gravarJson(AREA_SYNC, nome, { ultimaSyncMs: ms });

  const pararCache = leitor.ouvirColecaoNoCache(
    chave,
    (documentos) => {
      if (!ativo) return;
      noAparelho = documentos.length;
      aoMudar(ordenarDocumentos(documentos, ordem));
    },
    aoFalhar,
  );

  // Com o delta em dia com o servidor, o cache tem o que mudou desde a última marca: a contagem só diverge se faltar
  // algo mais antigo (outra carga, um aparelho que ficou muito tempo fora), e só então a coleção é relida.
  async function conferirContagem(): Promise<void> {
    try {
      const totalNoServidor = await leitor.contarColecao(chave);
      if (!ativo || totalNoServidor === noAparelho) return;
      // Sem ordem: a lista sai do cache, e um `orderBy` deixaria de fora quem não tem o campo.
      const todos = await leitor.consultarColecao(chave, []);
      if (!ativo) return;
      ultimaConhecida = maiorAtualizadoEm(todos, relogio.agora().getTime());
      gravarMarca(ultimaConhecida);
    } catch (erro) {
      if (comoErroApp(erro).codigo === 'rede.indisponivel') conferida = false;
      else registrarErro?.(erro);
    }
  }

  const desde = new Date(Math.max(0, salvo.ultimaSyncMs - margemMs));
  const pararDelta = leitor.ouvirFiltrosComSincronia(
    chave,
    [{ campo: 'atualizadoEm', op: '>', valor: desde }],
    (alterados, sincronizado) => {
      if (!ativo) return;
      if (alterados.length > 0) {
        ultimaConhecida = Math.max(ultimaConhecida, maiorAtualizadoEm(alterados, ultimaConhecida));
        gravarMarca(ultimaConhecida);
      }
      if (sincronizado && !conferida) {
        conferida = true;
        void conferirContagem();
      }
    },
    aoFalhar,
  );

  return () => {
    ativo = false;
    pararCache();
    pararDelta();
  };
}
