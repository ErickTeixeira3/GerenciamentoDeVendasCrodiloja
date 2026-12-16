// O estado e as contas do histórico de vendas (F5-T04.a, F7-T06; VENHIS-*; M11 corrigido, D-13, D-29, D-30): os
// filtros (origem, período dos últimos 90 dias, categorias e coleções), as vendas filtradas exclusivamente pelo
// retrato gravado e os indicadores em reais a partir dos cálculos inteiros do domínio.
import { useEffect, useMemo, useState } from 'react';

import { dataIsoLocal, periodoAteHoje } from '@plataforma/dominio/datas';
import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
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

/**
 * O dia de hoje (`AAAA-MM-DD` local), conferido ao voltar à seção (o `<Activity>` refaz os efeitos), ao voltar para o
 * app e a cada minuto. Antes do `<Activity>` (M7), a tela era montada de novo a cada troca de aba e recalculava o
 * período; mantida montada, o período ficava preso no dia em que abriu (conferência da R4, R-0117).
 */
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
}

export function useHistorico({ vendas, origens, categorias, colecoes, origemInicial, veCusto = true }: Entrada) {
  const [origemId, setOrigemId] = useState(() => origemInicial || TODAS);
  // VENHIS-02: os últimos 90 dias até hoje, acompanhando o dia enquanto as datas não forem mudadas na tela.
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

  const filtradas = useMemo(
    () =>
      filtrarVendasGravadas(vendas as unknown as readonly (VendaDoHistorico & ObjetoDeTelaV1)[], {
        origemId,
        inicio,
        fim,
        categorias: categoriasEscolhidas,
        colecoes: colecoesEscolhidas,
        validos,
      }) as unknown as ListaDeTelaV1,
    [vendas, origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas, validos],
  );

  const indicadores = useMemo(() => {
    const ind = calcularIndicadoresDoHistorico(
      filtradas as unknown as readonly VendaDoHistorico[],
      { categorias: categoriasEscolhidas, colecoes: colecoesEscolhidas, validos },
      { veCusto },
    );
    return {
      faturamento: reaisDeCentavos(ind.faturamentoCentavos),
      semRegra: reaisDeCentavos(ind.semRegraCentavos),
      ticket: reaisDeCentavos(ind.ticketCentavos),
      pedidos: ind.pedidos,
      itens: ind.itens,
      lucro: ind.lucroCentavos === null ? null : reaisDeCentavos(ind.lucroCentavos),
    };
  }, [filtradas, categoriasEscolhidas, colecoesEscolhidas, validos, veCusto]);

  const comFiltros = origemId !== TODAS || categoriasEscolhidas.length > 0 || colecoesEscolhidas.length > 0;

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
    /** "Limpar filtros": origem, categorias e coleções; o período fica (VENHIS-04). */
    limparFiltros: () => {
      setOrigemId(TODAS);
      setCategorias([]);
      setColecoes([]);
    },
    comFiltros,
    origensEmOrdem,
    categoriasEmOrdem,
    colecoesEmOrdem,
    filtradas,
    indicadores,
  };
}

export type Historico = ReturnType<typeof useHistorico>;
