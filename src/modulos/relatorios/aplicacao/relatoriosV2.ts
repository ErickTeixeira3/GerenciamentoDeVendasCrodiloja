// Serviços de aplicação de relatórios (F9-T02, F9-T03; D-68, D-73): KPIs do histórico e ranking do PDV por resumos.
import type {
  FonteDeHistoricoPaginado,
  FonteDeIndicadoresDeVendas,
  FonteDeRankingDeCategorias,
  IndicadoresDeVendas,
} from '@modulos/vendas/publico/aplicacao';
import { calcularIndicadoresDoHistorico, type VendaDoHistorico } from '@modulos/vendas/publico/dominio';
import type { Relogio } from '@plataforma/aplicacao/portas';
import { diaNoFuso, subtrairMeses } from '@plataforma/dominio/datas';
import { ZERO } from '@plataforma/dominio/dinheiro';
import type { ErroApp } from '@plataforma/dominio/erros';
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
  const indicadores: FonteDeIndicadoresDeVendas = {
    async calcular(filtro, { veCusto }): Promise<IndicadoresDeVendas> {
      const estrategia = escolherEstrategiaDeIndicadores(filtro);
      if (estrategia.modo === 'local') {
        const lista = await vendas.listarParaCalculo(filtro, { veCusto });
        return calcularIndicadoresDoHistorico(
          lista as unknown as readonly VendaDoHistorico[],
          {
            categorias: filtro.categorias,
            colecoes: filtro.colecoes,
            ...(filtro.validos ? { validos: filtro.validos } : {}),
          },
          { veCusto },
        );
      }

      const listaResumos = await resumos.consultarPeriodo(filtro.inicio, filtro.fim);
      const agregado = agregarResumosPorEstrategia(listaResumos, estrategia);
      const pedidos = estrategia.precisaCountServidor ? await vendas.contar(filtro) : agregado.pedidos;
      const ticketCentavos = ticketMedioDe(agregado.faturamentoCentavos, pedidos);

      if (!veCusto) {
        return {
          faturamentoCentavos: agregado.faturamentoCentavos,
          semRegraCentavos: agregado.semRegraCentavos,
          ticketCentavos,
          pedidos,
          itens: agregado.itens,
          lucroCentavos: null,
        };
      }

      if (pedidos === 0) {
        return {
          faturamentoCentavos: agregado.faturamentoCentavos,
          semRegraCentavos: agregado.semRegraCentavos,
          ticketCentavos,
          pedidos: 0,
          itens: agregado.itens,
          lucroCentavos: ZERO,
        };
      }

      const vendasPeriodo = await vendas.listarParaCalculo(filtro, { veCusto: true });
      const indLocal = calcularIndicadoresDoHistorico(
        vendasPeriodo as unknown as readonly VendaDoHistorico[],
        {
          categorias: filtro.categorias,
          colecoes: filtro.colecoes,
          ...(filtro.validos ? { validos: filtro.validos } : {}),
        },
        { veCusto: true },
      );

      return {
        faturamentoCentavos: agregado.faturamentoCentavos,
        semRegraCentavos: agregado.semRegraCentavos,
        ticketCentavos,
        pedidos,
        itens: agregado.itens,
        lucroCentavos: indLocal.lucroCentavos,
      };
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
