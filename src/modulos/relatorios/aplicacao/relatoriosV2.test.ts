import { describe, expect, it, vi } from 'vitest';

import { SEM_CATEGORIA } from '@modulos/catalogo/publico/dominio';
import type { FonteDeHistoricoPaginado } from '@modulos/vendas/publico/aplicacao';
import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { erroApp } from '@plataforma/dominio/erros';
import { criarRelogioManual } from '@plataforma/infra/adaptadores';
import { resumoDeDados } from '../dominio/agregacaoResumos';
import type { ResumoDoDia } from '../dominio/resumoDoDia';
import { criarServicosDeRelatorios, ESPERA_DO_RETRATO_MS, type RepositorioDeResumos } from './relatoriosV2';
import { itemListadoDeTeste, vendaListadaDeTeste } from '../../../../tests/suporte/vendaV2';

function criarMock(
  resumosLista = [
    resumoDeDados({
      vendas: 1,
      itensQtd: 2,
      totalCentavos: 2000,
      subtotalTabelaCentavos: 2000,
      porCategoria: { c1: { vendas: 1, itensQtd: 2, totalCentavos: 2000, subtotalTabelaCentavos: 2000 } },
    }),
  ],
) {
  let cache: Record<string, number> | null = null;
  const resumos: RepositorioDeResumos = {
    consultarPeriodo: vi.fn<RepositorioDeResumos['consultarPeriodo']>(() => Promise.resolve(resumosLista)),
    ouvirPeriodo: vi.fn<RepositorioDeResumos['ouvirPeriodo']>(() => () => undefined),
    lerCacheRanking: vi.fn<RepositorioDeResumos['lerCacheRanking']>(() => cache),
    gravarCacheRanking: vi.fn<RepositorioDeResumos['gravarCacheRanking']>((_dia, r) => {
      cache = r;
    }),
  };
  const vendas: FonteDeHistoricoPaginado = {
    buscarPagina: vi.fn<FonteDeHistoricoPaginado['buscarPagina']>(() =>
      Promise.resolve({ vendas: [], proximoCursor: null, temMais: false }),
    ),
    ouvirPrimeiraPagina: vi.fn<FonteDeHistoricoPaginado['ouvirPrimeiraPagina']>(() => () => undefined),
    contar: vi.fn<FonteDeHistoricoPaginado['contar']>(() => Promise.resolve(1)),
    listarParaCalculo: vi.fn<FonteDeHistoricoPaginado['listarParaCalculo']>(() =>
      // F13-T06: a consulta entrega a venda listada (`VendaListada`), com os mesmos valores de antes (o subtotal e o
      // total da linha, que antes faltavam, são os que a venda de R$ 20,00 sem desconto grava).
      Promise.resolve([
        vendaListadaDeTeste({
          id: 'v1',
          subtotalCentavos: 2000,
          totalCentavos: 2000,
          taxaCentavos: 100,
          comissaoCentavos: 200,
          itens: [
            itemListadoDeTeste({
              produtoId: 'p1',
              categoriaId: 'c1',
              quantidade: 2,
              precoTabelaCentavos: 1000,
              precoUnitarioCentavos: 1000,
              subtotalCentavos: 2000,
              totalCentavos: 2000,
              custoUnitarioCentavos: 400,
            }),
          ],
        }),
      ]),
    ),
  };
  const servicos = criarServicosDeRelatorios({
    resumos,
    vendas,
    relogio: criarRelogioManual(new Date('2026-12-17T12:00:00Z')),
    fusoHorario: 'America/Sao_Paulo',
  });
  return { resumos, vendas, servicos };
}

describe('criarServicosDeRelatorios (F9-T02, F9-T03)', () => {
  it('calcula os KPIs pelos resumos sem ler vendas nem custos', async () => {
    const { resumos, vendas, servicos } = criarMock();
    const ind = await servicos.indicadores.calcular({
      origemId: TODAS_AS_ORIGENS,
      inicio: '2026-12-01',
      fim: '2026-12-17',
      categorias: [],
      colecoes: [],
    });
    expect(resumos.consultarPeriodo).toHaveBeenCalledWith('2026-12-01', '2026-12-17');
    expect(vendas.listarParaCalculo).not.toHaveBeenCalled();
    expect(ind).toEqual({
      faturamentoCentavos: 2000,
      semRegraCentavos: 2000,
      ticketCentavos: 2000,
      pedidos: 1,
      itens: 2,
    });
  });

  it('usa count() para múltiplas categorias e cálculo local, sem custo, para filtros combinados / sem categoria', async () => {
    const { vendas, servicos } = criarMock();
    await servicos.indicadores.calcular({
      origemId: TODAS_AS_ORIGENS,
      inicio: '2026-12-01',
      fim: '2026-12-17',
      categorias: ['c1', 'c2'],
      colecoes: [],
    });
    expect(vendas.contar).toHaveBeenCalledTimes(1);

    const filtroLocal = {
      origemId: TODAS_AS_ORIGENS,
      inicio: '2026-12-01',
      fim: '2026-12-17',
      categorias: [SEM_CATEGORIA],
      colecoes: [],
    };
    const local = await servicos.indicadores.calcular(filtroLocal);
    // F14-T04.c (AF-50): os indicadores não leem custos; o lucro é à parte, sob pedido. F15-T05.c (AF-63): saem das
    // vendas que a tela já ouve, também as que só o aparelho tem.
    expect(vendas.listarParaCalculo).toHaveBeenCalledWith(filtroLocal, { veCusto: false, doAparelho: true });
    expect(local).not.toHaveProperty('lucroCentavos');
  });

  it('o lucro é calculado sob pedido, com os custos, num período de até 92 dias (D-91, D-105)', async () => {
    const { vendas, servicos } = criarMock();
    // 2000 - 800 (custo) - 100 (taxa) - 200 (comissão) = 900
    expect(
      await servicos.indicadores.calcularLucro({
        origemId: TODAS_AS_ORIGENS,
        inicio: '2026-12-01',
        fim: '2026-12-17',
        categorias: [],
        colecoes: [],
      }),
    ).toEqual({ ok: true, valor: 900 });
    expect(vendas.listarParaCalculo).toHaveBeenCalledWith(expect.objectContaining({ inicio: '2026-12-01' }), {
      veCusto: true,
    });

    const longo = await servicos.indicadores.calcularLucro({
      origemId: TODAS_AS_ORIGENS,
      inicio: '2026-09-15', // 93 dias até 17/12
      fim: '2026-12-17',
      categorias: [],
      colecoes: [],
    });
    const semInicio = await servicos.indicadores.calcularLucro({
      origemId: TODAS_AS_ORIGENS,
      inicio: '',
      fim: '2026-12-17',
      categorias: [],
      colecoes: [],
    });
    for (const recusa of [longo, semInicio]) {
      expect(recusa).toEqual({ ok: false, erro: { codigo: 'relatorios.periodoDoLucro', detalhes: { dias: 92 } } });
    }
    expect(vendas.listarParaCalculo).toHaveBeenCalledTimes(1);
  });

  it('o período ouvido calcula pelo retrato dos resumos e só avisa quando o conteúdo muda (F14-T04.d, AF-50)', async () => {
    const { resumos, servicos } = criarMock();
    let entregar: (lista: readonly ResumoDoDia[], sincronizado: boolean) => void = () => undefined;
    vi.mocked(resumos.ouvirPeriodo).mockImplementation((_inicio, _fim, aoMudar) => {
      entregar = aoMudar;
      return () => undefined;
    });
    const avisos = vi.fn<() => void>();
    const parar = servicos.ouvirMudancas('2026-12-01', '2026-12-17', avisos, () => undefined);
    const filtro = {
      origemId: TODAS_AS_ORIGENS,
      inicio: '2026-12-01',
      fim: '2026-12-17',
      categorias: [],
      colecoes: [],
    };
    const dia = resumoDeDados({ vendas: 2, itensQtd: 3, totalCentavos: 5000, subtotalTabelaCentavos: 5000 });

    // Do cache (antes do servidor): avisa. O 1º cálculo espera o retrato do servidor (F14-T04.e), que confirma o mesmo
    // conteúdo: não avisa de novo, e o cálculo sai do retrato, sem ler o período.
    entregar([dia], false);
    expect(avisos).toHaveBeenCalledTimes(1);
    const primeiro = servicos.indicadores.calcular(filtro);
    entregar([dia], true);
    expect((await primeiro).faturamentoCentavos).toBe(5000);
    expect(avisos).toHaveBeenCalledTimes(1);
    expect(resumos.consultarPeriodo).not.toHaveBeenCalled();

    // Uma venda muda o resumo do dia: avisa, e o cálculo usa o retrato novo.
    entregar([resumoDeDados({ vendas: 3, itensQtd: 4, totalCentavos: 6000, subtotalTabelaCentavos: 6000 })], true);
    expect(avisos).toHaveBeenCalledTimes(2);
    expect((await servicos.indicadores.calcular(filtro)).pedidos).toBe(3);

    // Sem o listener, o período volta a ser lido.
    parar();
    await servicos.indicadores.calcular(filtro);
    expect(resumos.consultarPeriodo).toHaveBeenCalledTimes(1);
  });

  it('sem o retrato do servidor no prazo (sem rede), o 1º cálculo lê o período; parar o listener libera quem espera', async () => {
    vi.useFakeTimers();
    try {
      const { resumos, servicos } = criarMock();
      const filtro = {
        origemId: TODAS_AS_ORIGENS,
        inicio: '2026-12-01',
        fim: '2026-12-17',
        categorias: [],
        colecoes: [],
      };
      const parar = servicos.ouvirMudancas(
        '2026-12-01',
        '2026-12-17',
        () => undefined,
        () => undefined,
      );
      const noPrazo = servicos.indicadores.calcular(filtro);
      await vi.advanceTimersByTimeAsync(ESPERA_DO_RETRATO_MS);
      expect((await noPrazo).faturamentoCentavos).toBe(2000);
      expect(resumos.consultarPeriodo).toHaveBeenCalledTimes(1);

      const esperando = servicos.indicadores.calcular(filtro);
      parar();
      await esperando;
      expect(resumos.consultarPeriodo).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('F15-T05.c (AF-62): sem rede, os indicadores saem do que o aparelho tem do período, e nunca de um vazio', async () => {
    vi.useFakeTimers();
    try {
      const { resumos, servicos } = criarMock();
      const semRede = erroApp('rede.indisponivel');
      vi.mocked(resumos.consultarPeriodo).mockRejectedValue(semRede);
      let entregar: (lista: readonly ResumoDoDia[], sincronizado: boolean) => void = () => undefined;
      vi.mocked(resumos.ouvirPeriodo).mockImplementation((_inicio, _fim, aoMudar) => {
        entregar = aoMudar;
        return () => undefined;
      });
      const nada = () => undefined;
      servicos.ouvirMudancas('2026-12-01', '2026-12-17', nada, nada);
      const filtro = {
        origemId: TODAS_AS_ORIGENS,
        inicio: '2026-12-01',
        fim: '2026-12-17',
        categorias: [],
        colecoes: [],
      };
      entregar([], false);
      const vazio = servicos.indicadores.calcular(filtro).catch((erro: unknown) => erro);
      await vi.advanceTimersByTimeAsync(ESPERA_DO_RETRATO_MS);
      expect(await vazio).toBe(semRede);

      entregar([resumoDeDados({ vendas: 2, itensQtd: 3, totalCentavos: 5000, subtotalTabelaCentavos: 5000 })], false);
      const doAparelho = servicos.indicadores.calcular(filtro);
      await vi.advanceTimersByTimeAsync(ESPERA_DO_RETRATO_MS);
      expect(await doAparelho).toMatchObject({ faturamentoCentavos: 5000, pedidos: 2 });

      // Outra falha (a cota, por exemplo) sobe com o motivo.
      const cota = erroApp('cota.esgotada');
      vi.mocked(resumos.consultarPeriodo).mockRejectedValue(cota);
      const semCota = servicos.indicadores.calcular(filtro).catch((erro: unknown) => erro);
      await vi.advanceTimersByTimeAsync(ESPERA_DO_RETRATO_MS);
      expect(await semCota).toBe(cota);
    } finally {
      vi.useRealTimers();
    }
  });

  it('F15-T05.c (AF-62): sem rede, a ordem das categorias do PDV falha e não fica gravada para o dia', async () => {
    const { resumos, servicos } = criarMock();
    const semRede = erroApp('rede.indisponivel');
    vi.mocked(resumos.consultarPeriodo).mockRejectedValueOnce(semRede);
    const agora = new Date('2026-12-17T15:00:00Z');
    await expect(servicos.rankingCategorias.obterRanking(agora)).rejects.toBe(semRede);
    expect(resumos.gravarCacheRanking).not.toHaveBeenCalled();
    expect(await servicos.rankingCategorias.obterRanking(agora)).toEqual({ c1: 2 });
  });

  it('ranking de categorias do PDV lê resumos dos últimos 6 meses e usa cache diário', async () => {
    const { resumos, servicos } = criarMock();
    const r1 = await servicos.rankingCategorias.obterRanking(new Date('2026-12-17T15:00:00Z'));
    expect(r1).toEqual({ c1: 2 });
    expect(resumos.consultarPeriodo).toHaveBeenCalledWith('2026-06-17', '2026-12-17');

    const r2 = await servicos.rankingCategorias.obterRanking(new Date('2026-12-17T18:00:00Z'));
    expect(r2).toEqual({ c1: 2 });
    expect(resumos.consultarPeriodo).toHaveBeenCalledTimes(1);
  });
});
