// O estado e as contas do histórico de vendas (F5-T04.a; antes `VendasList.jsx` 19-232; VENHIS-*): os filtros (origem,
// período dos últimos 90 dias, categorias e coleções), as vendas filtradas pelo domínio (M11, como hoje) e os
// indicadores. As contas são as de hoje, em reais (D-18, D-81); os indicadores pelo que foi gravado são da F7-T06.
import { useMemo, useState } from 'react';

import { periodoAteHoje } from '@plataforma/dominio/datas';
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import {
  filtrarVendasV1,
  TODAS_AS_ORIGENS as TODAS,
  type ClassificacaoAtual,
  type VendaParaFiltroV1,
} from '../../dominio/filtroDeVendasV1';
import { diferencaDaVendaV1, regraPorOrigemV1, type ContextoDaRegraV1 } from './diferencaDaRegraV1';

export { SEM_CATEGORIA, SEM_COLECAO, TODAS };

const nomeDe = (o: ObjetoDeTelaV1): string => (typeof o['nome'] === 'string' ? o['nome'] : '');
const emOrdem = (lista: ListaDeTelaV1) =>
  [...lista].sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), 'pt-BR', { sensitivity: 'base' }));
const itensDe = (venda: ObjetoDeTelaV1): readonly Readonly<Record<string, unknown>>[] =>
  Array.isArray(venda['itens']) ? (venda['itens'] as Readonly<Record<string, unknown>>[]) : [];
const numero = (v: unknown) => Number(v) || 0;

interface Entrada {
  readonly vendas: ListaDeTelaV1;
  readonly origens: ListaDeTelaV1;
  readonly produtos: ListaDeTelaV1;
  readonly categorias: ListaDeTelaV1;
  readonly colecoes: ListaDeTelaV1;
  readonly regras: ListaDeTelaV1;
  /** A origem do topo quando a tela abriu: o filtro começa nela (VENHIS-01). */
  readonly origemInicial: string;
}

export function useHistorico({ vendas, origens, produtos, categorias, colecoes, regras, origemInicial }: Entrada) {
  const [origemId, setOrigemId] = useState(() => origemInicial || TODAS);
  const [periodo] = useState(() => periodoAteHoje(new Date(), 90));
  const [inicio, setInicio] = useState(periodo.inicio);
  const [fim, setFim] = useState(periodo.fim);
  const [categoriasEscolhidas, setCategorias] = useState<readonly string[]>([]);
  const [colecoesEscolhidas, setColecoes] = useState<readonly string[]>([]);

  const origensEmOrdem = useMemo(() => emOrdem(origens), [origens]);
  const categoriasEmOrdem = useMemo(() => emOrdem(categorias), [categorias]);
  const colecoesEmOrdem = useMemo(() => emOrdem(colecoes), [colecoes]);
  const produtosPorId = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);

  const filtradas = useMemo(
    () =>
      filtrarVendasV1(
        vendas as unknown as readonly (VendaParaFiltroV1 & ObjetoDeTelaV1)[],
        { origemId, inicio, fim, categorias: categoriasEscolhidas, colecoes: colecoesEscolhidas },
        produtosPorId as ReadonlyMap<string, ClassificacaoAtual>,
      ) as unknown as ListaDeTelaV1,
    [vendas, origemId, inicio, fim, categoriasEscolhidas, colecoesEscolhidas, produtosPorId],
  );

  const contextoDaRegra = useMemo<ContextoDaRegraV1>(
    () => ({ produtos: produtosPorId, regras, regraPorOrigem: regraPorOrigemV1(regras) }),
    [produtosPorId, regras],
  );

  // Os indicadores de hoje (VENHIS-05 a VENHIS-09): somas em reais, na ordem da lista.
  const indicadores = useMemo(() => {
    let faturamento = 0;
    let semRegra = 0;
    let itens = 0;
    let lucro = 0;
    for (const v of filtradas) {
      const total = numero(v['valorTotal']);
      faturamento += total;
      const d = diferencaDaVendaV1(v, contextoDaRegra);
      semRegra += d.temDiferenca ? d.totalSemRegra : total;
      const linhas = itensDe(v);
      itens += linhas.reduce((soma, i) => soma + numero(i['quantidade']), 0);
      const custo = linhas.reduce((soma, i) => soma + numero(i['precoCusto']) * numero(i['quantidade']), 0);
      lucro += total - custo - numero(v['taxaPagamento']);
    }
    const pedidos = filtradas.length;
    return { faturamento, semRegra, ticket: pedidos ? faturamento / pedidos : 0, pedidos, itens, lucro };
  }, [filtradas, contextoDaRegra]);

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
    produtosPorId,
    contextoDaRegra,
    filtradas,
    indicadores,
  };
}

export type Historico = ReturnType<typeof useHistorico>;
