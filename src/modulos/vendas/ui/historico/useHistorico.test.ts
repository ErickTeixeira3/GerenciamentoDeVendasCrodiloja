// @vitest-environment jsdom
// O lucro sob pedido do histórico, com as fontes da sessão (F14-T04.c; AF-50; D-91, D-105).
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import type { FonteDeHistoricoPaginado } from '../../aplicacao/consultaHistorico';
import type { FonteDeIndicadoresDeVendas } from '../../aplicacao/relatoriosPortas';
import { itemListadoDeTeste, vendaListadaDeTeste } from '../../../../../tests/suporte/vendaV2';
import { useHistorico } from './useHistorico';

const VENDA = vendaListadaDeTeste({
  id: 'v1',
  subtotalCentavos: 2000,
  totalCentavos: 2000,
  itens: [
    itemListadoDeTeste({
      produtoId: 'p1',
      quantidade: 2,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 1000,
      subtotalCentavos: 2000,
      totalCentavos: 2000,
      custoUnitarioCentavos: 400,
    }),
  ],
});

function fontes() {
  let avisar: () => void = () => undefined;
  const paginada: FonteDeHistoricoPaginado = {
    buscarPagina: vi.fn<FonteDeHistoricoPaginado['buscarPagina']>(() =>
      Promise.resolve({ vendas: [VENDA], proximoCursor: null, temMais: false }),
    ),
    contar: vi.fn<FonteDeHistoricoPaginado['contar']>(() => Promise.resolve(1)),
    listarParaCalculo: vi.fn<FonteDeHistoricoPaginado['listarParaCalculo']>(() => Promise.resolve([VENDA])),
  };
  const indicadores: FonteDeIndicadoresDeVendas = {
    calcular: vi.fn<FonteDeIndicadoresDeVendas['calcular']>(() =>
      Promise.resolve({
        faturamentoCentavos: centavos(2000),
        semRegraCentavos: centavos(2000),
        ticketCentavos: centavos(2000),
        pedidos: 1,
        itens: 2,
      }),
    ),
    calcularLucro: vi.fn<FonteDeIndicadoresDeVendas['calcularLucro']>(() => Promise.resolve(sucesso(centavos(1200)))),
  };
  // O 1º aviso do listener é o retrato inicial, que o histórico ignora.
  const observar = (_i: string, _f: string, aoMudar: () => void) => {
    avisar = aoMudar;
    aoMudar();
    return () => undefined;
  };
  return { paginada, indicadores, observar, mudou: () => act(() => avisar()) };
}

const ENTRADA = { vendas: [], origens: [], categorias: [], colecoes: [], origemInicial: '' };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 29, 12, 0));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useHistorico: o lucro sob pedido (D-105)', () => {
  it('abre nos últimos 31 dias, calcula o lucro só no pedido e o marca desatualizado depois de uma venda', async () => {
    const f = fontes();
    const { result } = renderHook(() =>
      useHistorico({
        ...ENTRADA,
        fontePaginada: f.paginada,
        fonteIndicadores: f.indicadores,
        observarMudancas: f.observar,
      }),
    );
    await waitFor(() => expect(result.current.carregando).toBe(false));
    expect([result.current.inicio, result.current.fim]).toEqual(['2026-11-28', '2026-12-29']);
    expect(result.current.indicadores.faturamento).toBe(20);
    expect(f.indicadores.calcularLucro).not.toHaveBeenCalled();
    expect(result.current.lucro).toMatchObject({ valor: null, calculando: false, cabe: true, desatualizado: false });

    await act(async () => result.current.lucro?.calcular());
    expect(f.indicadores.calcularLucro).toHaveBeenCalledWith(expect.objectContaining({ inicio: '2026-11-28' }));
    expect(result.current.lucro).toMatchObject({ valor: 12, desatualizado: false });

    // Uma venda no período: os indicadores e a página recarregam; o lucro fica, marcado para recalcular.
    f.mudou();
    await waitFor(() => expect(f.indicadores.calcular).toHaveBeenCalledTimes(2));
    expect(f.indicadores.calcularLucro).toHaveBeenCalledTimes(1);
    expect(result.current.lucro).toMatchObject({ valor: 12, desatualizado: true });
    await act(async () => result.current.lucro?.calcular());
    expect(result.current.lucro).toMatchObject({ valor: 12, desatualizado: false });

    // Outro período, outro pedido.
    act(() => result.current.escolherInicio('2026-12-01'));
    expect(result.current.lucro).toMatchObject({ valor: null, calculando: false });
  });

  it('acima de 92 dias não calcula; a recusa e a falha da leitura aparecem no cartão', async () => {
    const f = fontes();
    const { result } = renderHook(() =>
      useHistorico({ ...ENTRADA, fontePaginada: f.paginada, fonteIndicadores: f.indicadores }),
    );
    act(() => result.current.escolherInicio('2026-09-27'));
    expect(result.current.lucro?.cabe).toBe(false);
    await act(async () => result.current.lucro?.calcular());
    expect(f.indicadores.calcularLucro).not.toHaveBeenCalled();

    act(() => result.current.escolherInicio('2026-09-28'));
    vi.mocked(f.indicadores.calcularLucro).mockResolvedValueOnce(falha(erroApp('relatorios.periodoDoLucro')));
    await act(async () => result.current.lucro?.calcular());
    expect(result.current.lucro).toMatchObject({
      valor: null,
      calculando: false,
      erro: 'O lucro é calculado para um período de até 92 dias.',
    });

    vi.mocked(f.indicadores.calcularLucro).mockRejectedValueOnce(new Error('sem rede'));
    await act(async () => result.current.lucro?.calcular());
    expect(result.current.lucro).toMatchObject({ valor: null, erro: 'sem rede' });
  });

  it('sem o serviço de relatórios, lê as vendas do período com custo; sem custo.ver, não há lucro', async () => {
    const f = fontes();
    const { result } = renderHook(() => useHistorico({ ...ENTRADA, fontePaginada: f.paginada }));
    await act(async () => result.current.lucro?.calcular());
    expect(f.paginada.listarParaCalculo).toHaveBeenCalledWith(expect.objectContaining({ fim: '2026-12-29' }), {
      veCusto: true,
    });
    expect(result.current.lucro?.valor).toBe(12);

    const semCusto = renderHook(() => useHistorico({ ...ENTRADA, fontePaginada: f.paginada, veCusto: false }));
    expect(semCusto.result.current.lucro).toBeUndefined();
  });
});
