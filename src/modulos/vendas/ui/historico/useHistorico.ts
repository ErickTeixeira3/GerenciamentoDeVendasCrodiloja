// O estado e as contas do histórico de vendas (F5-T04.a, F7-T06, F9-T02; VENHIS-*; M11, D-13, D-29, D-30, D-68):
// filtros, paginação por cursor e indicadores via `Resumos` (com fallback em memória para testes unitários isolados).
// Desde a F13-T06 (AF-25), sobre as entidades da sessão (as não excluídas, por nome) e a `VendaListada`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { dataIsoLocal, periodoAteHoje } from '@plataforma/dominio/datas';
import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import { naoExcluidosPorNome } from '@plataforma/dominio/ordenacao';
import { SEM_CATEGORIA, SEM_COLECAO, type ClassificacaoDoCatalogo } from '@modulos/catalogo/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import type { FiltroDeConsultaDeVendas, FonteDeHistoricoPaginado } from '../../aplicacao/consultaHistorico';
import type { FonteDeIndicadoresDeVendas, IndicadoresDeVendas } from '../../aplicacao/relatoriosPortas';
import { TODAS_AS_ORIGENS as TODAS } from '../../dominio/filtroDeVendasV1';
import { calcularIndicadoresDoHistorico, filtrarVendasGravadas, type VendaListada } from '../../dominio/historicoV2';

export { SEM_CATEGORIA, SEM_COLECAO, TODAS };

const DIAS_DO_PERIODO = 90;
const UM_MINUTO = 60_000;

function useDiaDeHoje(): string {
  const [dia, setDia] = useState(() => dataIsoLocal(new Date()));
  useEffect(() => {
    const conferir = () => setDia(dataIsoLocal(new Date()));
    conferir();
    const relogio = setInterval(conferir, UM_MINUTO);
    document.addEventListener('visibilitychange', conferir);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', conferir);
    };
  }, []);
  return dia;
}

interface Entrada {
  readonly vendas: readonly VendaListada[];
  readonly origens: readonly Origem[];
  readonly categorias: readonly ClassificacaoDoCatalogo[];
  readonly colecoes: readonly ClassificacaoDoCatalogo[];
  /** A origem do topo quando a tela abriu: o filtro começa nela (VENHIS-01). */
  readonly origemInicial: string;
  readonly veCusto?: boolean;
  readonly fontePaginada?: FonteDeHistoricoPaginado;
  readonly fonteIndicadores?: FonteDeIndicadoresDeVendas;
  readonly observarMudancas?: (
    inicio: string,
    fim: string,
    aoMudar: () => void,
    aoFalhar: (erro: unknown) => void,
  ) => () => void;
}

interface EstadoPaginado {
  readonly vendas: readonly VendaListada[];
  readonly proximoCursor: unknown | null;
  readonly temMais: boolean;
  readonly chaveConcluida: string;
  readonly carregandoMais: boolean;
}

const formatarIndicadores = (ind: {
  faturamentoCentavos: Centavos;
  semRegraCentavos: Centavos;
  ticketCentavos: Centavos;
  pedidos: number;
  itens: number;
  lucroCentavos: Centavos | null;
}) => ({
  faturamento: reaisDeCentavos(ind.faturamentoCentavos),
  semRegra: reaisDeCentavos(ind.semRegraCentavos),
  ticket: reaisDeCentavos(ind.ticketCentavos),
  pedidos: ind.pedidos,
  itens: ind.itens,
  lucro: ind.lucroCentavos === null ? null : reaisDeCentavos(ind.lucroCentavos),
});

export function useHistorico({
  vendas,
  origens,
  categorias,
  colecoes,
  origemInicial,
  veCusto = true,
  fontePaginada,
  fonteIndicadores,
  observarMudancas,
}: Entrada) {
  const [origemId, setOrigemId] = useState(() => origemInicial || TODAS);
  const hoje = useDiaDeHoje();
  const padrao = useMemo(() => periodoAteHoje(new Date(`${hoje}T12:00:00`), DIAS_DO_PERIODO), [hoje]);
  const [escolhido, setEscolhido] = useState<{ readonly inicio: string; readonly fim: string } | null>(null);
  const inicio = escolhido?.inicio ?? padrao.inicio;
  const fim = escolhido?.fim ?? padrao.fim;
  const setInicio = (valor: string) => setEscolhido({ inicio: valor, fim });
  const setFim = (valor: string) => setEscolhido({ inicio, fim: valor });
  const [categoriasEscolhidas, setCategorias] = useState<readonly string[]>([]);
  const [colecoesEscolhidas, setColecoes] = useState<readonly string[]>([]);

  const origensEmOrdem = useMemo(() => naoExcluidosPorNome(origens), [origens]);
  const categoriasEmOrdem = useMemo(() => naoExcluidosPorNome(categorias), [categorias]);
  const colecoesEmOrdem = useMemo(() => naoExcluidosPorNome(colecoes), [colecoes]);

  // As que existem hoje: o item com uma excluída conta como "Sem categoria" ou "Sem coleção" (M13).
  const validos = useMemo(
    () => ({
      categorias: new Set(categoriasEmOrdem.map((c) => c.id)),
      colecoes: new Set(colecoesEmOrdem.map((c) => c.id)),
    }),
    [categoriasEmOrdem, colecoesEmOrdem],
  );

  const filtroConsulta = useMemo<FiltroDeConsultaDeVendas>(
    () => ({
      origemId,
      inicio,
      fim,
      categorias: categoriasEscolhidas,
      colecoes: colecoesEscolhidas,
      validos,
    }),
    [origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas, validos],
  );

  const [versaoMudanca, setVersaoMudanca] = useState(0);
  const chaveConsulta = useMemo(
    () =>
      JSON.stringify({
        origemId,
        inicio,
        fim,
        categoriasEscolhidas,
        colecoesEscolhidas,
        veCusto,
        versaoMudanca,
      }),
    [origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas, veCusto, versaoMudanca],
  );
  const [paginado, setPaginado] = useState<EstadoPaginado>({
    vendas: [],
    proximoCursor: null,
    temMais: false,
    chaveConcluida: '',
    carregandoMais: false,
  });
  const [indicadoresRemotos, setIndicadoresRemotos] = useState<IndicadoresDeVendas | null>(null);
  const geracao = useRef(0);

  useEffect(() => {
    if (!observarMudancas) return;
    let primeiro = true;
    return observarMudancas(
      inicio,
      fim,
      () => {
        if (primeiro) {
          primeiro = false;
          return;
        }
        setVersaoMudanca((v) => v + 1);
      },
      () => undefined,
    );
  }, [observarMudancas, inicio, fim]);

  useEffect(() => {
    if (!fontePaginada) return;
    const id = ++geracao.current;
    void Promise.all([
      fontePaginada.buscarPagina(filtroConsulta),
      fonteIndicadores ? fonteIndicadores.calcular(filtroConsulta, { veCusto }) : Promise.resolve(null),
    ])
      .then(([pagina, ind]) => {
        if (geracao.current !== id) return;
        setPaginado({
          vendas: pagina.vendas,
          proximoCursor: pagina.proximoCursor,
          temMais: pagina.temMais,
          chaveConcluida: chaveConsulta,
          carregandoMais: false,
        });
        if (ind) setIndicadoresRemotos(ind);
      })
      .catch(() => {
        if (geracao.current !== id) return;
        setPaginado((atual) => ({ ...atual, chaveConcluida: chaveConsulta }));
      });
  }, [fontePaginada, fonteIndicadores, filtroConsulta, veCusto, chaveConsulta]);

  const carregarMais = useCallback(async () => {
    if (!fontePaginada || !paginado.temMais || paginado.carregandoMais) return;
    const id = geracao.current;
    setPaginado((atual) => ({ ...atual, carregandoMais: true }));
    try {
      const pagina = await fontePaginada.buscarPagina(filtroConsulta, { cursor: paginado.proximoCursor });
      if (geracao.current !== id) return;
      setPaginado((atual) => {
        const existentes = new Set(atual.vendas.map((v) => v.id));
        const novas = pagina.vendas.filter((v) => !existentes.has(v.id));
        return {
          vendas: [...atual.vendas, ...novas],
          proximoCursor: pagina.proximoCursor,
          temMais: pagina.temMais,
          chaveConcluida: atual.chaveConcluida,
          carregandoMais: false,
        };
      });
    } catch {
      if (geracao.current === id) setPaginado((atual) => ({ ...atual, carregandoMais: false }));
    }
  }, [fontePaginada, filtroConsulta, paginado.temMais, paginado.carregandoMais, paginado.proximoCursor]);

  const filtradasLocal = useMemo(() => {
    if (fontePaginada) return [] as readonly VendaListada[];
    return filtrarVendasGravadas(vendas, {
      origemId,
      inicio,
      fim,
      categorias: categoriasEscolhidas,
      colecoes: colecoesEscolhidas,
      validos,
    });
  }, [fontePaginada, vendas, origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas, validos]);

  const filtradas = fontePaginada ? paginado.vendas : filtradasLocal;

  const indicadores = useMemo(() => {
    if (fontePaginada && fonteIndicadores && indicadoresRemotos) {
      return formatarIndicadores(indicadoresRemotos);
    }
    const ind = calcularIndicadoresDoHistorico(
      filtradas,
      { categorias: categoriasEscolhidas, colecoes: colecoesEscolhidas, validos },
      { veCusto },
    );
    return formatarIndicadores(ind);
  }, [
    fontePaginada,
    fonteIndicadores,
    indicadoresRemotos,
    filtradas,
    categoriasEscolhidas,
    colecoesEscolhidas,
    validos,
    veCusto,
  ]);

  const comFiltros = origemId !== TODAS || categoriasEscolhidas.length > 0 || colecoesEscolhidas.length > 0;
  const periodoAlterado = escolhido !== null;

  return {
    origemId,
    escolherOrigem: setOrigemId,
    inicio,
    escolherInicio: setInicio,
    fim,
    escolherFim: setFim,
    categoriasEscolhidas,
    escolherCategorias: setCategorias,
    colecoesEscolhidas,
    escolherColecoes: setColecoes,
    limparFiltros: () => {
      setOrigemId(TODAS);
      setCategorias([]);
      setColecoes([]);
    },
    comFiltros,
    periodoAlterado,
    origensEmOrdem,
    categoriasEmOrdem,
    colecoesEmOrdem,
    filtradas,
    indicadores,
    temMais: fontePaginada ? paginado.temMais : false,
    carregando: fontePaginada ? paginado.chaveConcluida !== chaveConsulta : false,
    carregandoMais: fontePaginada ? paginado.carregandoMais : false,
    carregarMais,
    recarregar: () => setVersaoMudanca((v) => v + 1),
  };
}

export type Historico = ReturnType<typeof useHistorico>;
