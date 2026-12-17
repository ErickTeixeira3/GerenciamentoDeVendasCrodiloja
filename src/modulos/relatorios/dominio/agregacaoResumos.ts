// Agregação pura de `Resumos/{AAAA-MM-DD}` para KPIs do histórico e ranking de categorias do PDV (F9-T02, F9-T03; D-68).
import { SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { centavos, ZERO, type Centavos } from '@plataforma/dominio/dinheiro';
import { fatiaVazia, resumoVazio, type FatiaDoResumo, type ResumoDoDia } from './resumoDoDia';

export interface FiltroParaResumos {
  readonly origemId: string;
  readonly categorias: readonly string[];
  readonly colecoes: readonly string[];
}

export type EstrategiaDeIndicadores =
  | { readonly modo: 'resumoTotal'; readonly precisaCountServidor: false }
  | { readonly modo: 'resumoPorOrigem'; readonly origemId: string; readonly precisaCountServidor: false }
  | { readonly modo: 'resumoPorCategoria'; readonly ids: readonly string[]; readonly precisaCountServidor: boolean }
  | { readonly modo: 'resumoPorColecao'; readonly ids: readonly string[]; readonly precisaCountServidor: boolean }
  | { readonly modo: 'local'; readonly precisaCountServidor: false };

export interface ResumoAgregado {
  readonly faturamentoCentavos: Centavos;
  readonly semRegraCentavos: Centavos;
  readonly pedidos: number;
  readonly itens: number;
}

const numeroSeguro = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

function fatiaDeDados(v: unknown): FatiaDoResumo {
  if (typeof v !== 'object' || v === null) return fatiaVazia();
  const r = v as Readonly<Record<string, unknown>>;
  return {
    vendas: numeroSeguro(r['vendas']),
    itensQtd: numeroSeguro(r['itensQtd']),
    totalCentavos: numeroSeguro(r['totalCentavos']),
    subtotalTabelaCentavos: numeroSeguro(r['subtotalTabelaCentavos']),
  };
}

function mapaDeFatias(v: unknown): Record<string, FatiaDoResumo> {
  if (typeof v !== 'object' || v === null) return {};
  const resultado: Record<string, FatiaDoResumo> = {};
  for (const [k, raw] of Object.entries(v)) resultado[k] = fatiaDeDados(raw);
  return resultado;
}

/** Converte um documento bruto de `Resumos/{dia}` para `ResumoDoDia` com padrões seguros. */
export function resumoDeDados(dados: Readonly<Record<string, unknown>>): ResumoDoDia {
  const base = resumoVazio();
  return {
    ...base,
    vendas: numeroSeguro(dados['vendas']),
    canceladas: numeroSeguro(dados['canceladas']),
    itensQtd: numeroSeguro(dados['itensQtd']),
    subtotalCentavos: numeroSeguro(dados['subtotalCentavos']),
    subtotalTabelaCentavos: numeroSeguro(dados['subtotalTabelaCentavos']),
    descontoCentavos: numeroSeguro(dados['descontoCentavos']),
    totalCentavos: numeroSeguro(dados['totalCentavos']),
    taxaCentavos: numeroSeguro(dados['taxaCentavos']),
    comissaoCentavos: numeroSeguro(dados['comissaoCentavos']),
    porOrigem: mapaDeFatias(dados['porOrigem']),
    porEdicao: mapaDeFatias(dados['porEdicao']),
    porPagamento: mapaDeFatias(dados['porPagamento']),
    porCategoria: mapaDeFatias(dados['porCategoria']),
    porColecao: mapaDeFatias(dados['porColecao']),
    porVendedor: mapaDeFatias(dados['porVendedor']),
    semCategoria: fatiaDeDados(dados['semCategoria']),
    semColecao: fatiaDeDados(dados['semColecao']),
  };
}

/** Decide se os KPIs vêm direto de `Resumos` (com eventual `count()`) ou de cálculo local em filtros combinados/órfãos. */
export function escolherEstrategiaDeIndicadores(filtro: FiltroParaResumos): EstrategiaDeIndicadores {
  const temOrigem = filtro.origemId !== TODAS_AS_ORIGENS;
  const temCats = filtro.categorias.length > 0;
  const temCols = filtro.colecoes.length > 0;
  const especialCat = filtro.categorias.includes(SEM_CATEGORIA);
  const especialCol = filtro.colecoes.includes(SEM_COLECAO);

  if (especialCat || especialCol || (temOrigem && (temCats || temCols)) || (temCats && temCols)) {
    return { modo: 'local', precisaCountServidor: false };
  }
  if (!temOrigem && !temCats && !temCols) {
    return { modo: 'resumoTotal', precisaCountServidor: false };
  }
  if (temOrigem) {
    return { modo: 'resumoPorOrigem', origemId: filtro.origemId, precisaCountServidor: false };
  }
  if (temCats) {
    return {
      modo: 'resumoPorCategoria',
      ids: filtro.categorias,
      precisaCountServidor: filtro.categorias.length > 1,
    };
  }
  return {
    modo: 'resumoPorColecao',
    ids: filtro.colecoes,
    precisaCountServidor: filtro.colecoes.length > 1,
  };
}

/** Soma faturamento, subtotal de tabela, pedidos e itens dos resumos do período conforme a estratégia. */
export function agregarResumosPorEstrategia(
  resumos: readonly ResumoDoDia[],
  estrategia: Exclude<EstrategiaDeIndicadores, { readonly modo: 'local' }>,
): ResumoAgregado {
  let faturamento = 0;
  let tabela = 0;
  let pedidos = 0;
  let itens = 0;

  for (const r of resumos) {
    if (estrategia.modo === 'resumoTotal') {
      faturamento += r.totalCentavos;
      tabela += r.subtotalTabelaCentavos;
      pedidos += r.vendas;
      itens += r.itensQtd;
      continue;
    }
    if (estrategia.modo === 'resumoPorOrigem') {
      const f = r.porOrigem[estrategia.origemId];
      if (!f) continue;
      faturamento += f.totalCentavos;
      tabela += f.subtotalTabelaCentavos;
      pedidos += f.vendas;
      itens += f.itensQtd;
      continue;
    }
    const mapa = estrategia.modo === 'resumoPorCategoria' ? r.porCategoria : r.porColecao;
    for (const id of estrategia.ids) {
      const f = mapa[id];
      if (!f) continue;
      faturamento += f.totalCentavos;
      tabela += f.subtotalTabelaCentavos;
      pedidos += f.vendas;
      itens += f.itensQtd;
    }
  }

  return {
    faturamentoCentavos: centavos(Math.max(0, Math.round(faturamento))),
    semRegraCentavos: centavos(Math.max(0, Math.round(tabela))),
    pedidos: Math.max(0, pedidos),
    itens: Math.max(0, itens),
  };
}

export const ticketMedioDe = (faturamentoCentavos: Centavos, pedidos: number): Centavos =>
  pedidos > 0 ? centavos(Math.round(faturamentoCentavos / pedidos)) : ZERO;

/** Soma `porCategoria[id].itensQtd` de todos os resumos para ordenar categorias no PDV (F9-T03). */
export function rankingDeCategoriasDosResumos(resumos: readonly ResumoDoDia[]): Record<string, number> {
  const totais: Record<string, number> = {};
  for (const r of resumos) {
    for (const [categoriaId, fatia] of Object.entries(r.porCategoria)) {
      if (fatia.itensQtd > 0) totais[categoriaId] = (totais[categoriaId] ?? 0) + fatia.itensQtd;
    }
  }
  return totais;
}
