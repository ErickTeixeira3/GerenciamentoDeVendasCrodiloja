// Serviços de aplicação de relatórios (F9-T02, F9-T03; D-68, D-73): KPIs do histórico e ranking do PDV por resumos.
// Desde a F14-T04.c (AF-50; D-91, D-105), os indicadores não leem as vendas para o lucro: ele é calculado à parte, sob
// pedido, num período de até 92 dias. Desde a F14-T04.d (AF-50), o período ouvido pelo histórico guarda o retrato dos
// resumos em dia com o servidor, e os indicadores dele saem desse retrato, sem reler o período a cada venda. Desde a
// F14-T04.e, o 1º cálculo de um período ouvido espera esse retrato (até `ESPERA_DO_RETRATO_MS`), em vez de ler o
// período de novo.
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
  // Cada período ouvido: o retrato em dia com o servidor (o listener mantém o cache, e o cálculo não relê o período) e
  // os cálculos que esperam por ele.
  const ouvidos = new Map<string, { retrato: Resumos | null; esperando: ((lista: Resumos | null) => void)[] }>();
  const chaveDoPeriodo = (inicio: string, fim: string) => `${inicio}|${fim}`;

  function retratoDoPeriodo(inicio: string, fim: string): Promise<Resumos | null> {
    const ouvido = ouvidos.get(chaveDoPeriodo(inicio, fim));
    if (!ouvido) return Promise.resolve(null);
    if (ouvido.retrato) return Promise.resolve(ouvido.retrato);
    return new Promise((resolver) => {
      const prazo = setTimeout(() => resolver(null), ESPERA_DO_RETRATO_MS);
      ouvido.esperando.push((lista) => {
        clearTimeout(prazo);
        resolver(lista);
      });
    });
  }

  function entregarRetrato(ouvido: { esperando: ((lista: Resumos | null) => void)[] }, lista: Resumos | null) {
    for (const esperar of ouvido.esperando.splice(0)) esperar(lista);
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

      const listaResumos =
        (await retratoDoPeriodo(filtro.inicio, filtro.fim)) ??
        (await resumos.consultarPeriodo(filtro.inicio, filtro.fim));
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
    ouvirMudancas(inicio, fim, aoMudar, aoFalhar) {
      const chave = chaveDoPeriodo(inicio, fim);
      const ouvido = { retrato: null as Resumos | null, esperando: [] as ((lista: Resumos | null) => void)[] };
      ouvidos.set(chave, ouvido);
      let anterior: string | null = null;
      const parar = resumos.ouvirPeriodo(
        inicio,
        fim,
        (lista, sincronizado) => {
          // Só o retrato em dia com o servidor serve ao cálculo; sem rede, o cálculo lê o período no cache, como antes.
          ouvido.retrato = sincronizado ? lista : null;
          if (sincronizado) entregarRetrato(ouvido, lista);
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
        if (ouvidos.get(chave) === ouvido) ouvidos.delete(chave);
        entregarRetrato(ouvido, null);
        parar();
      };
    },
  };
}
