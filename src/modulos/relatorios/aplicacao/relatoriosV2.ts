// Serviços de aplicação de relatórios (F9-T02, F9-T03; D-68, D-73): KPIs do histórico e ranking do PDV por resumos.
// Desde a F14-T04.c (AF-50; D-91, D-105), os indicadores não leem as vendas para o lucro: ele é calculado à parte, sob
// pedido, num período de até 92 dias. Desde a F14-T04.d (AF-50), o período ouvido pelo histórico guarda o retrato dos
// resumos em dia com o servidor, e os indicadores dele saem desse retrato, sem reler o período a cada venda. Desde a
// F14-T04.e, o 1º cálculo de um período ouvido espera esse retrato (até `ESPERA_DO_RETRATO_MS`), em vez de ler o
// período de novo. Desde a F15-T05.c (AF-62), a consulta falha sem rede: os indicadores saem então do retrato que o
// aparelho tem do período, como a lista ao lado, e o lucro e a ordem das categorias, que precisam de tudo, não saem.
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
import { criarRetratosOuvidos } from '@plataforma/aplicacao/retratosOuvidos';
import { diaNoFuso, subtrairMeses } from '@plataforma/dominio/datas';
import { ZERO } from '@plataforma/dominio/dinheiro';
import { comoErroApp, erroApp, falha, sucesso, type ErroApp } from '@plataforma/dominio/erros';
import {
  agregarResumosPorEstrategia,
  escolherEstrategiaDeIndicadores,
  rankingDeCategoriasDosResumos,
  ticketMedioDe,
} from '../dominio/agregacaoResumos';
import type { ResumoDoDia } from '../dominio/resumoDoDia';

export type AoFalharRelatorios = (erro: ErroApp) => void;

/** Quanto o cálculo de um período ouvido espera o retrato do listener antes de ler o período (sem rede, por exemplo). */
export const ESPERA_DO_RETRATO_MS = 2_000;

type Resumos = readonly ResumoDoDia[];

export interface RepositorioDeResumos {
  consultarPeriodo(inicio: string, fim: string): Promise<readonly ResumoDoDia[]>;
  /** Os resumos do período, a cada mudança; `sincronizado` diz se o retrato já está em dia com o servidor. */
  ouvirPeriodo(
    inicio: string,
    fim: string,
    aoMudar: (resumos: readonly ResumoDoDia[], sincronizado: boolean) => void,
    aoFalhar: AoFalharRelatorios,
  ): () => void;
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
  // Os períodos ouvidos: o listener mantém o retrato, e o cálculo não relê o período.
  const periodos = criarRetratosOuvidos<Resumos>();
  const chaveDoPeriodo = (inicio: string, fim: string) => `${inicio}|${fim}`;

  async function resumosDoPeriodo(inicio: string, fim: string): Promise<Resumos> {
    const chave = chaveDoPeriodo(inicio, fim);
    const emDia = await periodos.ler(chave, { esperaMs: ESPERA_DO_RETRATO_MS });
    if (emDia) return emDia.valor;
    try {
      return await resumos.consultarPeriodo(inicio, fim);
    } catch (causa) {
      const doAparelho = await periodos.ler(chave, { esperaMs: 0, doAparelho: true });
      // Um retrato vazio do aparelho não diz que não houve venda: a falha sobe com o motivo.
      if (comoErroApp(causa).codigo === 'rede.indisponivel' && doAparelho?.valor.length) return doAparelho.valor;
      throw causa;
    }
  }

  const classificacao = (filtro: FiltroDeConsultaDeVendas) => ({
    categorias: filtro.categorias,
    colecoes: filtro.colecoes,
    ...(filtro.validos ? { validos: filtro.validos } : {}),
  });

  const indicadores: FonteDeIndicadoresDeVendas = {
    async calcular(filtro): Promise<IndicadoresDeVendas> {
      const estrategia = escolherEstrategiaDeIndicadores(filtro);
      if (estrategia.modo === 'local') {
        const lista = await vendas.listarParaCalculo(filtro, { veCusto: false, doAparelho: true });
        const ind = calcularIndicadoresDoHistorico(lista, classificacao(filtro), { veCusto: false });
        return {
          faturamentoCentavos: ind.faturamentoCentavos,
          semRegraCentavos: ind.semRegraCentavos,
          ticketCentavos: ind.ticketCentavos,
          pedidos: ind.pedidos,
          itens: ind.itens,
        };
      }

      const agregado = agregarResumosPorEstrategia(await resumosDoPeriodo(filtro.inicio, filtro.fim), estrategia);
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
    ouvirMudancas(inicio, fim, aoMudar, aoFalhar) {
      const periodo = periodos.abrir(chaveDoPeriodo(inicio, fim));
      let anterior: string | null = null;
      const parar = resumos.ouvirPeriodo(
        inicio,
        fim,
        (lista, sincronizado) => {
          periodo.entregar(lista, sincronizado);
          // Só a mudança de conteúdo avisa: o retrato do servidor igual ao do cache, ou a confirmação de uma gravação
          // local, não muda os resumos.
          const assinatura = JSON.stringify(lista);
          if (assinatura === anterior) return;
          anterior = assinatura;
          aoMudar();
        },
        aoFalhar,
      );
      return () => {
        periodo.fechar();
        parar();
      };
    },
  };
}
