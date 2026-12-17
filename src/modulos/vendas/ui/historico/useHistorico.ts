// O estado e as contas do histórico de vendas (F5-T04.a, F7-T06, F9-T02; VENHIS-*; M11, D-13, D-29, D-30, D-68):
// filtros, paginação por cursor e indicadores via `Resumos` (com fallback em memória para testes unitários isolados).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { dataIsoLocal, periodoAteHoje } from '@plataforma/dominio/datas';
import { reaisDeCentavos, type Centavos } from '@plataforma/dominio/dinheiro';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import type { FiltroDeConsultaDeVendas, FonteDeHistoricoPaginado } from '../../aplicacao/consultaHistorico';
import type { FonteDeIndicadoresDeVendas, IndicadoresDeVendas } from '../../aplicacao/relatoriosPortas';
import { TODAS_AS_ORIGENS as TODAS } from '../../dominio/filtroDeVendasV1';
import {
  calcularIndicadoresDoHistorico,
  filtrarVendasGravadas,
  type VendaDoHistorico,
} from '../../dominio/historicoV2';

export { SEM_CATEGORIA, SEM_COLECAO, TODAS };

const nomeDe = (o: ObjetoDeTelaV1): string => (typeof o['nome'] === 'string' ? o['nome'] : '');
const emOrdem = (lista: ListaDeTelaV1) =>
  [...lista].sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), 'pt-BR', { sensitivity: 'base' }));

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
  readonly vendas: ListaDeTelaV1;
  readonly origens: ListaDeTelaV1;
  readonly categorias: ListaDeTelaV1;
  readonly colecoes: ListaDeTelaV1;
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
  readonly vendas: ListaDeTelaV1;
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

  const origensEmOrdem = useMemo(() => emOrdem(origens), [origens]);
  const categoriasEmOrdem = useMemo(() => emOrdem(categorias), [categorias]);
  const colecoesEmOrdem = useMemo(() => emOrdem(colecoes), [colecoes]);

  const validos = useMemo(
    () => ({
      categorias: new Set(categorias.map((c) => c.id)),
      colecoes: new Set(colecoes.map((c) => c.id)),
    }),
    [categorias, colecoes],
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
          vendas: pagina.vendas as unknown as ListaDeTelaV1,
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
        const novas = (pagina.vendas as unknown as ListaDeTelaV1).filter((v) => !existentes.has(v.id));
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
    if (fontePaginada) return [] as ListaDeTelaV1;
    return filtrarVendasGravadas(vendas as unknown as readonly (VendaDoHistorico & ObjetoDeTelaV1)[], {
      origemId,
      inicio,
      fim,
      categorias: categoriasEscolhidas,
      colecoes: colecoesEscolhidas,
      validos,
    }) as unknown as ListaDeTelaV1;
  }, [fontePaginada, vendas, origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas, validos]);

  const filtradas = fontePaginada ? paginado.vendas : filtradasLocal;

  const indicadores = useMemo(() => {
    if (fontePaginada && fonteIndicadores && indicadoresRemotos) {
      return formatarIndicadores(indicadoresRemotos);
    }
    const ind = calcularIndicadoresDoHistorico(
      filtradas as unknown as readonly VendaDoHistorico[],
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
