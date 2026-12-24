import { describe, expect, it, vi } from 'vitest';

import { SEM_CATEGORIA } from '@modulos/catalogo/publico/dominio';
import type { FonteDeHistoricoPaginado } from '@modulos/vendas/publico/aplicacao';
import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { criarRelogioManual } from '@plataforma/infra/adaptadores';
import { resumoDeDados } from '../dominio/agregacaoResumos';
import { criarServicosDeRelatorios, type RepositorioDeResumos } from './relatoriosV2';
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
  it('vendedor (sem custo.ver) calcula KPIs pelos resumos sem ler vendas nem custos', async () => {
    const { resumos, vendas, servicos } = criarMock();
    const ind = await servicos.indicadores.calcular(
      { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-17', categorias: [], colecoes: [] },
      { veCusto: false },
    );
    expect(resumos.consultarPeriodo).toHaveBeenCalledWith('2026-12-01', '2026-12-17');
    expect(vendas.listarParaCalculo).not.toHaveBeenCalled();
    expect(ind).toEqual({
      faturamentoCentavos: 2000,
      semRegraCentavos: 2000,
      ticketCentavos: 2000,
      pedidos: 1,
      itens: 2,
      lucroCentavos: null,
    });
  });

  it('usa count() para múltiplas categorias e cálculo local para filtros combinados / sem categoria', async () => {
    const { vendas, servicos } = criarMock();
    await servicos.indicadores.calcular(
      { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-17', categorias: ['c1', 'c2'], colecoes: [] },
      { veCusto: false },
    );
    expect(vendas.contar).toHaveBeenCalledTimes(1);

    const local = await servicos.indicadores.calcular(
      {
        origemId: TODAS_AS_ORIGENS,
        inicio: '2026-12-01',
        fim: '2026-12-17',
        categorias: [SEM_CATEGORIA],
        colecoes: [],
      },
      { veCusto: true },
    );
    expect(vendas.listarParaCalculo).toHaveBeenCalledTimes(1);
    expect(local.lucroCentavos).toBe(0);
  });

  it('gerente (veCusto) calcula lucro e sem vendas retorna ZERO sem ler vendas', async () => {
    const { vendas, servicos } = criarMock([]);
    const vazio = await servicos.indicadores.calcular(
      { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-17', categorias: [], colecoes: [] },
      { veCusto: true },
    );
    expect(vazio.lucroCentavos).toBe(0);
    expect(vendas.listarParaCalculo).not.toHaveBeenCalled();

    const cheio = criarMock();
    const comLucro = await cheio.servicos.indicadores.calcular(
      { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-17', categorias: [], colecoes: [] },
      { veCusto: true },
    );
    // 2000 - 800 (custo) - 100 (taxa) - 200 (comissão) = 900
    expect(comLucro.lucroCentavos).toBe(900);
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
