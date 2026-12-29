// O estado e as contas do histórico de vendas (F5-T04.a, F7-T06, F9-T02; VENHIS-*; M11, D-13, D-29, D-30, D-68):
// filtros, paginação por cursor e indicadores via `Resumos` (com fallback em memória para testes unitários isolados).
// Desde a F13-T06 (AF-25), sobre as entidades da sessão (as não excluídas, por nome) e a `VendaListada`.
// Desde a F14-T04.c (AF-50; D-91, D-105), o período abre nos últimos 31 dias, e o lucro, que lê as vendas do período, só
// é calculado quando se pede, num período de até 92 dias. Uma venda depois do cálculo o marca como desatualizado.
// Desde a F14-T04.d (AF-50), a primeira página é ouvida quando a fonte ouve o filtro, e uma venda noutro aparelho chega
// sem reler a página; os indicadores são recalculados à parte, pelo retrato dos resumos.
// Desde a F14-T05 (AF-31, AF-51), a página e os indicadores que não puderam ser lidos mostram o motivo, com "Tentar de
// novo", e a escuta dos resumos que falha fica no console.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { periodoAteHoje } from '@plataforma/dominio/datas';
import { reaisDeCentavos, ZERO, type Centavos } from '@plataforma/dominio/dinheiro';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { naoExcluidosPorNome } from '@plataforma/dominio/ordenacao';
import { SEM_CATEGORIA, SEM_COLECAO, type ClassificacaoDoCatalogo } from '@modulos/catalogo/publico/dominio';
import type { Origem } from '@modulos/origens/publico/dominio';
import type {
  FiltroDeConsultaDeVendas,
  FonteDeHistoricoPaginado,
  PaginaDeVendas,
} from '../../aplicacao/consultaHistorico';
import type { FonteDeIndicadoresDeVendas, IndicadoresDeVendas } from '../../aplicacao/relatoriosPortas';
import { TODAS_AS_ORIGENS as TODAS } from '../../dominio/filtroDeVendasV1';
import { calcularIndicadoresDoHistorico, filtrarVendasGravadas, type VendaListada } from '../../dominio/historicoV2';
import { DIAS_DO_PERIODO_PADRAO, periodoCabeNoLucro } from '../../dominio/periodoDoHistorico';
import type { LucroDoHistorico } from './IndicadoresDoHistorico';
import { useDiaDeHoje } from './useDiaDeHoje';

export { SEM_CATEGORIA, SEM_COLECAO, TODAS };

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
  /** A falha da página, com o motivo (F14-T05); `null` quando ela foi lida. */
  readonly erro: string | null;
}

/** O lucro pedido para um filtro: `valor` e `erro` nulos enquanto calcula; `versao` é a das mudanças no pedido. */
interface EstadoDoLucro {
  readonly chave: string;
  readonly versao: number;
  readonly valor: Centavos | null;
  readonly erro: string | null;
}

const formatarIndicadores = (ind: IndicadoresDeVendas) => ({
  faturamento: reaisDeCentavos(ind.faturamentoCentavos),
  semRegra: reaisDeCentavos(ind.semRegraCentavos),
  ticket: reaisDeCentavos(ind.ticketCentavos),
  pedidos: ind.pedidos,
  itens: ind.itens,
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
  const padrao = useMemo(() => periodoAteHoje(new Date(`${hoje}T12:00:00`), DIAS_DO_PERIODO_PADRAO), [hoje]);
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
  // A chave do filtro (sem a versão das mudanças): a da página ouvida e a do lucro pedido.
  const chaveDoFiltro = useMemo(
    () => JSON.stringify({ origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas }),
    [origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas],
  );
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
    erro: null,
  });
  const [indicadoresRemotos, setIndicadoresRemotos] = useState<IndicadoresDeVendas | null>(null);
  const [erroDosIndicadores, setErroDosIndicadores] = useState<string | null>(null);
  // "Tentar de novo" (F14-T05): também volta a ouvir a página, cuja escuta parou na falha.
  const [tentativa, setTentativa] = useState(0);
  const geracao = useRef(0);
  const geracaoDosIndicadores = useRef(0);
  const ouvindoAPagina = useRef(false);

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
      // Sem a escuta, os indicadores só mudam com o filtro ou o "Tentar de novo": a falha fica no console (F14-T05).
      (erro) => console.error('Erro ao escutar os resumos do período:', erro),
    );
  }, [observarMudancas, inicio, fim, tentativa]);

  // A primeira página ouvida (F14-T04.d, AF-50): uma venda, edição ou cancelamento noutro aparelho chega sozinha, e a
  // página fica concluída para o filtro, qualquer que seja a versão das mudanças.
  useEffect(() => {
    ouvindoAPagina.current = false;
    if (!fontePaginada?.ouvirPrimeiraPagina) return;
    let ativa = true;
    const id = ++geracao.current;
    const concluir = (pagina: PaginaDeVendas | null, erro: unknown = null) => {
      if (!ativa || geracao.current !== id) return;
      setPaginado((atual) =>
        pagina
          ? { ...pagina, chaveConcluida: chaveDoFiltro, carregandoMais: false, erro: null }
          : { ...atual, chaveConcluida: chaveDoFiltro, erro: mensagemDoErro(erro) },
      );
    };
    const parar = fontePaginada.ouvirPrimeiraPagina(filtroConsulta, concluir, (erro) => concluir(null, erro));
    if (!parar) return;
    ouvindoAPagina.current = true;
    return () => {
      ativa = false;
      ouvindoAPagina.current = false;
      parar();
    };
  }, [fontePaginada, filtroConsulta, chaveDoFiltro, tentativa]);

  // Sem a página ouvida (filtros que a fonte não ouve, ou fonte sem listener), ela é consultada de novo a cada mudança.
  useEffect(() => {
    if (!fontePaginada || ouvindoAPagina.current) return;
    const id = ++geracao.current;
    void fontePaginada
      .buscarPagina(filtroConsulta)
      .then((pagina) => {
        if (geracao.current !== id) return;
        setPaginado({ ...pagina, chaveConcluida: chaveConsulta, carregandoMais: false, erro: null });
      })
      .catch((erro: unknown) => {
        if (geracao.current !== id) return;
        setPaginado((atual) => ({ ...atual, chaveConcluida: chaveConsulta, erro: mensagemDoErro(erro) }));
      });
  }, [fontePaginada, filtroConsulta, chaveConsulta]);

  // Os indicadores, a cada filtro e a cada mudança nos resumos do período.
  useEffect(() => {
    if (!fontePaginada || !fonteIndicadores) return;
    const id = ++geracaoDosIndicadores.current;
    void fonteIndicadores.calcular(filtroConsulta).then(
      (ind) => {
        if (geracaoDosIndicadores.current !== id) return;
        setIndicadoresRemotos(ind);
        setErroDosIndicadores(null);
      },
      (erro: unknown) => {
        if (geracaoDosIndicadores.current === id) setErroDosIndicadores(mensagemDoErro(erro));
      },
    );
  }, [fontePaginada, fonteIndicadores, filtroConsulta, versaoMudanca]);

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
          erro: null,
        };
      });
    } catch (erro) {
      // A página seguinte que falhou: as já carregadas ficam, o motivo aparece, e "Carregar mais" tenta de novo (F14-T05).
      if (geracao.current !== id) return;
      setPaginado((atual) => ({ ...atual, carregandoMais: false }));
      toast.error(t('vendas.historico.erroDaLista', { mensagem: mensagemDoErro(erro) }));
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
      { veCusto: false },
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
  ]);

  // O lucro sob pedido (D-105): vale para o filtro em que foi pedido; outro filtro volta ao botão.
  const [estadoDoLucro, setEstadoDoLucro] = useState<EstadoDoLucro | null>(null);
  const geracaoDoLucro = useRef(0);
  const cabeNoLucro = periodoCabeNoLucro(inicio, fim);
  const calcularLucro = useCallback(() => {
    if (!cabeNoLucro) return;
    const id = ++geracaoDoLucro.current;
    const pedido = { chave: chaveDoFiltro, versao: versaoMudanca };
    setEstadoDoLucro({ ...pedido, valor: null, erro: null });
    const doPeriodo = async (): Promise<Result<Centavos>> => {
      if (fonteIndicadores) return fonteIndicadores.calcularLucro(filtroConsulta);
      const lista = fontePaginada
        ? await fontePaginada.listarParaCalculo(filtroConsulta, { veCusto: true })
        : filtradasLocal;
      const { lucroCentavos } = calcularIndicadoresDoHistorico(
        lista,
        { categorias: categoriasEscolhidas, colecoes: colecoesEscolhidas, validos },
        { veCusto: true },
      );
      return sucesso(lucroCentavos ?? ZERO);
    };
    void doPeriodo()
      .then((r) => (r.ok ? { valor: r.valor, erro: null } : { valor: null, erro: mensagemDoErro(r.erro) }))
      .catch((erro: unknown) => ({ valor: null, erro: mensagemDoErro(erro) }))
      .then((resultado) => {
        if (geracaoDoLucro.current === id) setEstadoDoLucro({ ...pedido, ...resultado });
      });
  }, [
    cabeNoLucro,
    chaveDoFiltro,
    versaoMudanca,
    fonteIndicadores,
    fontePaginada,
    filtroConsulta,
    filtradasLocal,
    categoriasEscolhidas,
    colecoesEscolhidas,
    validos,
  ]);
  const doFiltro = estadoDoLucro?.chave === chaveDoFiltro ? estadoDoLucro : null;
  const lucro: LucroDoHistorico | undefined = veCusto
    ? {
        valor: doFiltro && doFiltro.valor !== null ? reaisDeCentavos(doFiltro.valor) : null,
        calculando: doFiltro !== null && doFiltro.valor === null && doFiltro.erro === null,
        desatualizado: doFiltro !== null && doFiltro.versao !== versaoMudanca,
        cabe: cabeNoLucro,
        erro: doFiltro?.erro ?? null,
        calcular: calcularLucro,
      }
    : undefined;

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
    /** Os indicadores que não puderam ser calculados, com o motivo (F14-T05). */
    erroDosIndicadores: fontePaginada && fonteIndicadores ? erroDosIndicadores : null,
    lucro,
    /** A página que não pôde ser lida, com o motivo (F14-T05). */
    erro: fontePaginada ? paginado.erro : null,
    temMais: fontePaginada ? paginado.temMais : false,
    // A página ouvida conclui com a chave do filtro; a consultada, com a da consulta (que muda com a versão).
    carregando: fontePaginada
      ? paginado.chaveConcluida !== chaveDoFiltro && paginado.chaveConcluida !== chaveConsulta
      : false,
    carregandoMais: fontePaginada ? paginado.carregandoMais : false,
    carregarMais,
    recarregar: () => setVersaoMudanca((v) => v + 1),
    tentarDeNovo: () => {
      setTentativa((n) => n + 1);
      setVersaoMudanca((v) => v + 1);
    },
  };
}

export type Historico = ReturnType<typeof useHistorico>;
