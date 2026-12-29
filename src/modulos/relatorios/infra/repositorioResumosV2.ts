// Repositório v2 de resumos diários da loja com cache diário do ranking do PDV (F9-T02, F9-T03; D-68).
import type { ArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import type { AoFalhar, FiltroDeLeitura, Leitor } from '@plataforma/infra/leitura';
import type { RepositorioDeResumos } from '../aplicacao/relatoriosV2';
import { resumoDeDados } from '../dominio/agregacaoResumos';
import { RESUMOS } from '../colecoes';

const AREA_RELATORIOS = 'relatorios';

const ehMapaDeRanking = (v: unknown): v is Record<string, number> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every((n) => typeof n === 'number');

function filtrosDoPeriodo(inicio: string, fim: string): FiltroDeLeitura[] {
  const filtros: FiltroDeLeitura[] = [];
  if (inicio) filtros.push({ campo: '__name__', op: '>=', valor: inicio });
  if (fim) filtros.push({ campo: '__name__', op: '<=', valor: fim });
  return filtros;
}

export function criarRepositorioDeResumosV2(
  leitor: Leitor,
  armazenamento?: ArmazenamentoDaSessao,
): RepositorioDeResumos {
  return {
    async consultarPeriodo(inicio, fim) {
      const docs = await leitor.consultarColecao(RESUMOS, filtrosDoPeriodo(inicio, fim));
      return docs.map((d) => resumoDeDados(d.dados));
    },
    ouvirPeriodo(inicio, fim, aoMudar, aoFalhar: AoFalhar) {
      return leitor.ouvirFiltrosComSincronia(
        RESUMOS,
        filtrosDoPeriodo(inicio, fim),
        (docs, sincronizado) =>
          aoMudar(
            docs.map((d) => resumoDeDados(d.dados)),
            sincronizado,
          ),
        aoFalhar,
      );
    },
    lerCacheRanking(dia) {
      return armazenamento?.lerJson(AREA_RELATORIOS, `ranking_${dia}`, ehMapaDeRanking) ?? null;
    },
    gravarCacheRanking(dia, ranking) {
      armazenamento?.gravarJson(AREA_RELATORIOS, `ranking_${dia}`, ranking);
    },
  };
}
