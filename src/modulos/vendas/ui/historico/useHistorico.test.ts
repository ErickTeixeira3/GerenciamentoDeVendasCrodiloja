// @vitest-environment jsdom
// O lucro sob pedido do histórico, com as fontes da sessão (F14-T04.c; AF-50; D-91, D-105).
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import type { FonteDeHistoricoPaginado, PaginaDeVendas } from '../../aplicacao/consultaHistorico';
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
    ouvirPrimeiraPagina: vi.fn<FonteDeHistoricoPaginado['ouvirPrimeiraPagina']>((_filtro, aoMudar) => {
      aoMudar({ vendas: [VENDA], proximoCursor: null, temMais: false });
      return () => undefined;
    }),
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

describe('useHistorico: a página ouvida (F14-T04.d, AF-50)', () => {
  it('a página ouvida chega sozinha; uma mudança nos resumos recalcula só os indicadores', async () => {
    const f = fontes();
    let entregar: (pagina: PaginaDeVendas) => void = () => undefined;
    vi.mocked(f.paginada.ouvirPrimeiraPagina).mockImplementation((_filtro, aoMudar) => {
      entregar = aoMudar;
      return () => undefined;
    });
    const { result } = renderHook(() =>
      useHistorico({
        ...ENTRADA,
        fontePaginada: f.paginada,
        fonteIndicadores: f.indicadores,
        observarMudancas: f.observar,
      }),
    );
    expect(result.current.carregando).toBe(true);
    act(() => entregar({ vendas: [VENDA], proximoCursor: null, temMais: false }));
    expect(result.current.carregando).toBe(false);
    expect(result.current.filtradas.map((v) => v.id)).toEqual(['v1']);

    f.mudou();
    await waitFor(() => expect(f.indicadores.calcular).toHaveBeenCalledTimes(2));
    expect(f.paginada.buscarPagina).not.toHaveBeenCalled();
    expect(result.current.carregando).toBe(false);

    // [AF-63 corrigido] Com filtros combinados, a página também é ouvida, e os indicadores, que saem das mesmas vendas,
    // são refeitos com ela. Antes, a página e o período inteiro eram consultados de novo a cada mudança.
    act(() => result.current.escolherOrigem('o1'));
    await waitFor(() => expect(f.indicadores.calcular).toHaveBeenCalledTimes(3));
    expect(result.current.carregando).toBe(true);
    act(() => entregar({ vendas: [VENDA], proximoCursor: null, temMais: false, doPeriodoOuvido: true }));
    await waitFor(() => expect(f.indicadores.calcular).toHaveBeenCalledTimes(4));
    act(() => entregar({ vendas: [], proximoCursor: null, temMais: false, doPeriodoOuvido: true }));
    await waitFor(() => expect(f.indicadores.calcular).toHaveBeenCalledTimes(5));
    expect(result.current.filtradas).toEqual([]);
    expect(f.paginada.buscarPagina).not.toHaveBeenCalled();
  });
});

describe('useHistorico: a leitura que falha mostra o motivo (F14-T05, AF-51)', () => {
  it('a página e os indicadores que falham dão o motivo; "Tentar de novo" lê e volta a ouvir', async () => {
    const f = fontes();
    const semRede = erroApp('rede.indisponivel');
    let falharAoOuvir: (erro: unknown) => void = () => undefined;
    let entregar: (pagina: PaginaDeVendas) => void = () => undefined;
    const ouvir = vi.mocked(f.paginada.ouvirPrimeiraPagina);
    ouvir.mockImplementation((_filtro, aoMudar, aoFalhar) => {
      entregar = aoMudar;
      falharAoOuvir = aoFalhar;
      return () => undefined;
    });
    vi.mocked(f.indicadores.calcular).mockRejectedValueOnce(semRede);
    const erroNoConsole = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const observar = vi.fn<
      (inicio: string, fim: string, aoMudar: () => void, aoFalhar: (erro: unknown) => void) => () => void
    >((_i, _f, _aoMudar, aoFalhar) => {
      aoFalhar(semRede);
      return () => undefined;
    });
    const { result } = renderHook(() =>
      useHistorico({
        ...ENTRADA,
        fontePaginada: f.paginada,
        fonteIndicadores: f.indicadores,
        observarMudancas: observar,
      }),
    );
    await waitFor(() => expect(result.current.erroDosIndicadores).toBe('Falha de conexão. Verifique sua internet.'));
    expect(erroNoConsole).toHaveBeenCalledWith('Erro ao escutar os resumos do período:', semRede);
    act(() => falharAoOuvir(semRede));
    expect(result.current.erro).toBe('Falha de conexão. Verifique sua internet.');
    expect(result.current.carregando).toBe(false);

    act(() => result.current.tentarDeNovo());
    expect(ouvir).toHaveBeenCalledTimes(2);
    expect(observar).toHaveBeenCalledTimes(2);
    act(() => entregar({ vendas: [VENDA], proximoCursor: null, temMais: false }));
    expect(result.current.erro).toBeNull();
    await waitFor(() => expect(result.current.erroDosIndicadores).toBeNull());
    expect(result.current.filtradas.map((v) => v.id)).toEqual(['v1']);
    erroNoConsole.mockRestore();
  });

  it('a página seguinte que falha fica com as já carregadas, e "Carregar mais" tenta de novo', async () => {
    const f = fontes();
    vi.mocked(f.paginada.ouvirPrimeiraPagina).mockImplementation((_filtro, aoMudar) => {
      aoMudar({ vendas: [VENDA], proximoCursor: 'c1', temMais: true });
      return () => undefined;
    });
    vi.mocked(f.paginada.buscarPagina).mockRejectedValueOnce(erroApp('rede.indisponivel'));
    const { result } = renderHook(() => useHistorico({ ...ENTRADA, fontePaginada: f.paginada }));
    await act(async () => result.current.carregarMais());
    expect(f.paginada.buscarPagina).toHaveBeenCalledWith(expect.anything(), { cursor: 'c1' });
    expect(result.current.filtradas.map((v) => v.id)).toEqual(['v1']);
    expect(result.current.carregandoMais).toBe(false);
    expect(result.current.temMais).toBe(true);
    expect(result.current.erro).toBeNull();
    vi.mocked(f.paginada.buscarPagina).mockResolvedValueOnce({
      vendas: [{ ...VENDA, id: 'v2' }],
      proximoCursor: null,
      temMais: false,
    });
    await act(async () => result.current.carregarMais());
    expect(result.current.filtradas.map((v) => v.id)).toEqual(['v1', 'v2']);
    expect(result.current.temMais).toBe(false);
  });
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
