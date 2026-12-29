// Serviços de aplicação de relatórios (F9-T02, F9-T03; D-68, D-73): KPIs do histórico e ranking do PDV por resumos.
// Desde a F14-T04.c (AF-50; D-91, D-105), os indicadores não leem as vendas para o lucro: ele é calculado à parte, sob
// pedido, num período de até 92 dias.
import type {
  FiltroDeConsultaDeVendas,
  FonteDeHistoricoPaginado,
  FonteDeIndicadoresDeVendas,
  FonteDeRankingDeCategorias,
  IndicadoresDeVendas,
} from '@modulos/vendas/publico/aplicacao';
import {
  calcularIndicadoresDoHistorico,
  DIAS_MAXIMOS_DO_LUCRO,
  periodoCabeNoLucro,
} from '@modulos/vendas/publico/dominio';
import type { Relogio } from '@plataforma/aplicacao/portas';
import { diaNoFuso, subtrairMeses } from '@plataforma/dominio/datas';
import { ZERO } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso, type ErroApp } from '@plataforma/dominio/erros';
import {
  agregarResumosPorEstrategia,
  escolherEstrategiaDeIndicadores,
  rankingDeCategoriasDosResumos,
  ticketMedioDe,
} from '../dominio/agregacaoResumos';
import type { ResumoDoDia } from '../dominio/resumoDoDia';

export type AoFalharRelatorios = (erro: ErroApp) => void;

export interface RepositorioDeResumos {
  consultarPeriodo(inicio: string, fim: string): Promise<readonly ResumoDoDia[]>;
  ouvirPeriodo(inicio: string, fim: string, aoMudar: () => void, aoFalhar: AoFalharRelatorios): () => void;
  lerCacheRanking(dia: string): Record<string, number> | null;
  gravarCacheRanking(dia: string, ranking: Record<string, number>): void;
}

export interface DependenciasDeRelatorios {
  readonly resumos: RepositorioDeResumos;
  readonly vendas: FonteDeHistoricoPaginado;
  readonly relogio: Relogio;
  readonly fusoHorario: string;
}

export function criarServicosDeRelatorios({ resumos, vendas, fusoHorario }: DependenciasDeRelatorios): {
  readonly indicadores: FonteDeIndicadoresDeVendas;
  readonly rankingCategorias: FonteDeRankingDeCategorias;
  readonly ouvirMudancas: (
    inicio: string,
    fim: string,
    aoMudar: () => void,
    aoFalhar: AoFalharRelatorios,
  ) => () => void;
} {
  const classificacao = (filtro: FiltroDeConsultaDeVendas) => ({
    categorias: filtro.categorias,
    colecoes: filtro.colecoes,
    ...(filtro.validos ? { validos: filtro.validos } : {}),
  });

  const indicadores: FonteDeIndicadoresDeVendas = {
    async calcular(filtro): Promise<IndicadoresDeVendas> {
      const estrategia = escolherEstrategiaDeIndicadores(filtro);
      if (estrategia.modo === 'local') {
        const lista = await vendas.listarParaCalculo(filtro, { veCusto: false });
        const ind = calcularIndicadoresDoHistorico(lista, classificacao(filtro), { veCusto: false });
        return {
          faturamentoCentavos: ind.faturamentoCentavos,
          semRegraCentavos: ind.semRegraCentavos,
          ticketCentavos: ind.ticketCentavos,
          pedidos: ind.pedidos,
          itens: ind.itens,
        };
      }

      const listaResumos = await resumos.consultarPeriodo(filtro.inicio, filtro.fim);
      const agregado = agregarResumosPorEstrategia(listaResumos, estrategia);
      const pedidos = estrategia.precisaCountServidor ? await vendas.contar(filtro) : agregado.pedidos;
      return {
        faturamentoCentavos: agregado.faturamentoCentavos,
        semRegraCentavos: agregado.semRegraCentavos,
        ticketCentavos: ticketMedioDe(agregado.faturamentoCentavos, pedidos),
        pedidos,
        itens: agregado.itens,
      };
    },

    async calcularLucro(filtro) {
      if (!periodoCabeNoLucro(filtro.inicio, filtro.fim)) {
        return falha(erroApp('relatorios.periodoDoLucro', { detalhes: { dias: DIAS_MAXIMOS_DO_LUCRO } }));
      }
      const lista = await vendas.listarParaCalculo(filtro, { veCusto: true });
      const { lucroCentavos } = calcularIndicadoresDoHistorico(lista, classificacao(filtro), { veCusto: true });
      return sucesso(lucroCentavos ?? ZERO);
    },
  };

  const rankingCategorias: FonteDeRankingDeCategorias = {
    async obterRanking(agora) {
      const hoje = diaNoFuso(agora, fusoHorario);
      const emCache = resumos.lerCacheRanking(hoje);
      if (emCache) return emCache;
      const seisMesesAtras = diaNoFuso(subtrairMeses(agora, 6), fusoHorario);
      const lista = await resumos.consultarPeriodo(seisMesesAtras, hoje);
      const ranking = rankingDeCategoriasDosResumos(lista);
      resumos.gravarCacheRanking(hoje, ranking);
      return ranking;
    },
  };

  return {
    indicadores,
    rankingCategorias,
    ouvirMudancas: (inicio, fim, aoMudar, aoFalhar) => resumos.ouvirPeriodo(inicio, fim, aoMudar, aoFalhar),
  };
}
