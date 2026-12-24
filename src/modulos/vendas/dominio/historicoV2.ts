// Histórico de vendas e KPIs calculados exclusivamente sobre o retrato gravado na venda (F7-T06; D-13, D-29, D-30;
// M11): nunca consulta o catálogo nem as regras atuais; com filtro de categoria ou coleção ativo, os KPIs somam apenas
// os itens que casam (alocando taxa e comissão pelo maior resto); e só risca o preço de tabela quando a regra reduziu
// o preço praticado.
import { dataDoInstante, limitesDoDiaLocal } from '@plataforma/dominio/datas';
import {
  alocarPeloMaiorResto,
  centavos,
  centavosDeReais,
  multiplicar,
  somar,
  ZERO,
  type Centavos,
} from '@plataforma/dominio/dinheiro';
import { casaComFiltroV1, SEM_CATEGORIA, SEM_COLECAO } from '@modulos/catalogo/publico/dominio';
import { calcularCustoTotal, calcularLucro } from './checkout/lucro';
import { TODAS_AS_ORIGENS, type FiltroDeVendasV1 } from './filtroDeVendasV1';
import { semRegraDaLinha, semRegraDaVenda } from './semRegra';
import type { ItemDaVendaV2, VendaV2 } from './vendaV2';

/** Um item como o histórico o lista: o gravado na venda, com o custo unitário que quem lê pode ver (D-29: 0 sem ele). */
export interface ItemDaVendaListada extends ItemDaVendaV2 {
  readonly custoUnitarioCentavos: number;
}

/**
 * A venda como o histórico a lista e a edição a abre (F13-T06; AF-25): a `VendaV2` gravada, com o id, a versão (a da
 * edição otimista, M2) e o custo de cada item. Substitui o objeto no formato da tela de hoje, em reais.
 */
export interface VendaListada extends VendaV2 {
  readonly id: string;
  readonly versao: number;
  readonly itens: readonly ItemDaVendaListada[];
}

export interface ItemDoHistorico {
  readonly produtoId?: string;
  readonly nome?: string;
  readonly quantidade?: number;
  readonly categoriaId?: string | null;
  readonly categoriaNome?: string | null;
  readonly colecaoId?: string | null;
  readonly colecaoNome?: string | null;
  readonly origemPreco?: string;
  readonly precoTabelaCentavos?: number;
  readonly precoOriginal?: number;
  readonly precoUnitarioCentavos?: number;
  readonly precoUnitario?: number;
  readonly subtotalCentavos?: number;
  readonly subtotal?: number;
  readonly descontoAlocadoCentavos?: number;
  readonly totalCentavos?: number;
  readonly custoUnitarioCentavos?: number;
  readonly precoCusto?: number;
}

export interface VendaDoHistorico {
  readonly id?: string;
  readonly origemId?: string | null;
  readonly eventoId?: string | null;
  readonly registradaEm?: unknown;
  readonly criadoEm?: unknown;
  readonly subtotalCentavos?: number;
  readonly descontoCentavos?: number;
  readonly totalCentavos?: number;
  readonly valorTotal?: number;
  readonly taxaCentavos?: number;
  readonly taxaPagamento?: number;
  readonly comissaoCentavos?: number;
  readonly comissao?: number;
  readonly categoriaIds?: readonly string[];
  readonly colecaoIds?: readonly string[];
  readonly semCategoria?: boolean;
  readonly semColecao?: boolean;
  readonly itens?: readonly ItemDoHistorico[];
}

export interface IndicadoresDoHistorico {
  readonly faturamentoCentavos: Centavos;
  readonly semRegraCentavos: Centavos;
  readonly ticketCentavos: Centavos;
  readonly pedidos: number;
  readonly itens: number;
  /** `null` quando quem lê não tem a permissão `custo.ver` (D-29). */
  readonly lucroCentavos: Centavos | null;
}

export interface DiferencaGravadaDoItem {
  readonly temDiferenca: boolean;
  readonly subtotalOriginalCentavos: Centavos;
  readonly subtotalPraticadoCentavos: Centavos;
}

export interface DiferencaGravadaDaVenda {
  readonly temDiferenca: boolean;
  readonly totalSemRegraCentavos: Centavos;
}

const valorEmCentavos = (emCentavos: number | undefined, emReais: number | undefined): Centavos =>
  centavos(
    typeof emCentavos === 'number' && Number.isFinite(emCentavos)
      ? Math.round(emCentavos)
      : centavosDeReais(Number(emReais) || 0),
  );

const unitarioDoItem = (item: ItemDoHistorico): Centavos =>
  valorEmCentavos(item.precoUnitarioCentavos, item.precoUnitario);

const tabelaDoItem = (item: ItemDoHistorico): Centavos => {
  if (typeof item.precoTabelaCentavos === 'number' && Number.isFinite(item.precoTabelaCentavos)) {
    return centavos(Math.round(item.precoTabelaCentavos));
  }
  if (item.precoOriginal !== undefined && item.precoOriginal !== null && !Number.isNaN(Number(item.precoOriginal))) {
    return centavosDeReais(Number(item.precoOriginal));
  }
  return unitarioDoItem(item);
};

const subtotalPraticadoDoItem = (item: ItemDoHistorico): Centavos => {
  if (typeof item.subtotalCentavos === 'number' && Number.isFinite(item.subtotalCentavos)) {
    return centavos(Math.round(item.subtotalCentavos));
  }
  if (typeof item.subtotal === 'number' && Number.isFinite(item.subtotal)) {
    return centavosDeReais(item.subtotal);
  }
  return multiplicar(unitarioDoItem(item), Number(item.quantidade) || 0);
};

const custoUnitarioDoItem = (item: ItemDoHistorico): Centavos =>
  valorEmCentavos(item.custoUnitarioCentavos, item.precoCusto);

const itemCasaComFiltro = (
  item: ItemDoHistorico,
  filtro: Pick<FiltroDeVendasV1, 'categorias' | 'colecoes' | 'validos'>,
): boolean =>
  casaComFiltroV1(item.categoriaId ?? '', filtro.categorias, SEM_CATEGORIA, filtro.validos?.categorias) &&
  casaComFiltroV1(item.colecaoId ?? '', filtro.colecoes, SEM_COLECAO, filtro.validos?.colecoes);

const cabecalhoCasaComFiltro = (
  venda: VendaDoHistorico,
  filtro: Pick<FiltroDeVendasV1, 'categorias' | 'colecoes' | 'validos'>,
): boolean => {
  const catOk =
    filtro.categorias.length === 0 ||
    filtro.categorias.some((f) =>
      f === SEM_CATEGORIA
        ? venda.semCategoria === true ||
          Boolean(filtro.validos?.categorias && venda.categoriaIds?.some((id) => !filtro.validos!.categorias!.has(id)))
        : Boolean(venda.categoriaIds?.includes(f)),
    );
  const colOk =
    filtro.colecoes.length === 0 ||
    filtro.colecoes.some((f) =>
      f === SEM_COLECAO
        ? venda.semColecao === true ||
          Boolean(filtro.validos?.colecoes && venda.colecaoIds?.some((id) => !filtro.validos!.colecoes!.has(id)))
        : Boolean(venda.colecaoIds?.includes(f)),
    );
  return catOk && colOk;
};

/**
 * Filtra as vendas exclusivamente pelo que foi gravado nelas (D-13, M11): origem, período, `categoriaId` e
 * `colecaoId` do retrato gravado na venda.
 */
export function filtrarVendasGravadas<V extends VendaDoHistorico>(vendas: readonly V[], filtro: FiltroDeVendasV1): V[] {
  const inicio = filtro.inicio ? limitesDoDiaLocal(filtro.inicio).inicio : null;
  const fim = filtro.fim ? limitesDoDiaLocal(filtro.fim).fim : null;
  const filtrarPorItem = filtro.categorias.length > 0 || filtro.colecoes.length > 0;
  return vendas.filter((v) => {
    if (filtro.origemId !== TODAS_AS_ORIGENS && v.origemId !== filtro.origemId && v.eventoId !== filtro.origemId) {
      return false;
    }
    const data = dataDoInstante(v.registradaEm ?? v.criadoEm);
    if (data && ((inicio && data < inicio) || (fim && data > fim))) return false;
    if (!filtrarPorItem) return true;
    const itens = v.itens ?? [];
    return itens.length > 0 ? itens.some((i) => itemCasaComFiltro(i, filtro)) : cabecalhoCasaComFiltro(v, filtro);
  });
}

/** Diferença gravada do item: só marca `temDiferenca` quando a regra cobrou menos que a tabela. */
export function diferencaGravadaDoItem(item: ItemDoHistorico): DiferencaGravadaDoItem {
  const qtd = Number(item.quantidade) || 0;
  const subtotalOriginalCentavos = multiplicar(tabelaDoItem(item), qtd);
  const subtotalPraticadoCentavos = subtotalPraticadoDoItem(item);
  return {
    temDiferenca: subtotalOriginalCentavos > subtotalPraticadoCentavos,
    subtotalOriginalCentavos,
    subtotalPraticadoCentavos,
  };
}

/** As linhas da venda como a conta do "sem regra" as lê (`semRegra.ts`, F11-T06). */
const linhasParaSemRegra = (venda: VendaDoHistorico) =>
  (venda.itens ?? []).map((item) => {
    const d = diferencaGravadaDoItem(item);
    return { tabelaCentavos: d.subtotalOriginalCentavos, praticadoCentavos: d.subtotalPraticadoCentavos };
  });

/**
 * Total "sem regra" da venda pela tabela gravada: `total + Σ(tabela − praticado)`. Só marca `temDiferenca` quando o
 * valor de tabela supera o total vendido (nunca risca preço quando a regra foi mais cara que a tabela). A decisão é a
 * de `semRegraDaVenda`, a mesma dos resumos do dia (F11-T06, AF-07).
 */
export function diferencaGravadaDaVenda(venda: VendaDoHistorico): DiferencaGravadaDaVenda {
  const linhas = linhasParaSemRegra(venda);
  const total = valorEmCentavos(venda.totalCentavos, venda.valorTotal);
  const diferenca = linhas.reduce((t, l) => t + l.tabelaCentavos - l.praticadoCentavos, 0);
  return {
    temDiferenca: semRegraDaVenda(total, linhas) > total,
    totalSemRegraCentavos: centavos(Math.max(0, total + diferenca)),
  };
}

function pesosParaAlocacao(itens: readonly ItemDoHistorico[], totais: readonly Centavos[]): readonly Centavos[] {
  const soma = totais.reduce((acc, t) => acc + t, 0);
  if (soma > 0) return totais;
  return itens.map(() => centavos(1));
}

/** O total de cada linha, depois do desconto: o gravado, ou o desconto da venda alocado pelo maior resto. */
function totaisPorItem(venda: VendaDoHistorico): readonly Centavos[] {
  const itens = venda.itens ?? [];
  const todosTemTotais =
    itens.length > 0 &&
    itens.every((i) => typeof i.totalCentavos === 'number' && typeof i.descontoAlocadoCentavos === 'number');
  if (todosTemTotais) {
    return itens.map((i) => centavos(Math.round(i.totalCentavos as number)));
  }
  const subtotais = itens.map(subtotalPraticadoDoItem);
  const descontoVenda =
    typeof venda.descontoCentavos === 'number'
      ? centavos(Math.round(venda.descontoCentavos))
      : centavos(
          Math.max(
            0,
            subtotais.reduce((acc, s) => acc + s, 0) - valorEmCentavos(venda.totalCentavos, venda.valorTotal),
          ),
        );
  const descontos = alocarPeloMaiorResto(descontoVenda, subtotais).map(centavos);
  return subtotais.map((s, idx) => centavos(Math.max(0, s - (descontos[idx] ?? 0))));
}

/**
 * Calcula os KPIs sobre as vendas já filtradas (D-13, D-29, D-30): quando há filtro de categoria ou coleção, soma
 * apenas os itens que casam, alocando taxa e comissão da venda proporcionalmente pelo maior resto.
 */
export function calcularIndicadoresDoHistorico(
  vendasFiltradas: readonly VendaDoHistorico[],
  filtro: Pick<FiltroDeVendasV1, 'categorias' | 'colecoes' | 'validos'>,
  opcoes: { readonly veCusto: boolean },
): IndicadoresDoHistorico {
  const porItem = filtro.categorias.length > 0 || filtro.colecoes.length > 0;
  let faturamentoCentavos = ZERO;
  let semRegraCentavos = ZERO;
  let custoTotalCentavos = ZERO;
  let taxaTotalCentavos = ZERO;
  let comissaoTotalCentavos = ZERO;
  let itensQtd = 0;

  for (const venda of vendasFiltradas) {
    const itens = venda.itens ?? [];
    const taxaVenda = valorEmCentavos(venda.taxaCentavos, venda.taxaPagamento);
    const comissaoVenda = valorEmCentavos(venda.comissaoCentavos, venda.comissao);

    if (!porItem) {
      const total = valorEmCentavos(venda.totalCentavos, venda.valorTotal);
      faturamentoCentavos = somar(faturamentoCentavos, total);
      semRegraCentavos = somar(semRegraCentavos, centavos(semRegraDaVenda(total, linhasParaSemRegra(venda))));
      taxaTotalCentavos = somar(taxaTotalCentavos, taxaVenda);
      comissaoTotalCentavos = somar(comissaoTotalCentavos, comissaoVenda);
      itensQtd += itens.reduce((s, i) => s + (Number(i.quantidade) || 0), 0);
      if (opcoes.veCusto) {
        custoTotalCentavos = somar(
          custoTotalCentavos,
          calcularCustoTotal(
            itens.map((i) => ({
              quantidade: Number(i.quantidade) || 0,
              custoUnitarioCentavos: custoUnitarioDoItem(i),
            })),
          ),
        );
      }
      continue;
    }

    const totais = totaisPorItem(venda);
    const pesos = pesosParaAlocacao(itens, totais);
    const taxasAlocadas = alocarPeloMaiorResto(taxaVenda, pesos);
    const comissoesAlocadas = alocarPeloMaiorResto(comissaoVenda, pesos);

    itens.forEach((item, idx) => {
      if (!itemCasaComFiltro(item, filtro)) return;
      const qtd = Number(item.quantidade) || 0;
      const itemTotal = totais[idx] ?? ZERO;
      const linha = {
        tabelaCentavos: multiplicar(tabelaDoItem(item), qtd),
        praticadoCentavos: subtotalPraticadoDoItem(item),
        totalCentavos: itemTotal,
      };
      faturamentoCentavos = somar(faturamentoCentavos, itemTotal);
      semRegraCentavos = somar(semRegraCentavos, centavos(semRegraDaLinha(linha)));
      taxaTotalCentavos = somar(taxaTotalCentavos, centavos(taxasAlocadas[idx] ?? 0));
      comissaoTotalCentavos = somar(comissaoTotalCentavos, centavos(comissoesAlocadas[idx] ?? 0));
      itensQtd += qtd;
      if (opcoes.veCusto) {
        custoTotalCentavos = somar(custoTotalCentavos, multiplicar(custoUnitarioDoItem(item), qtd));
      }
    });
  }

  const pedidos = vendasFiltradas.length;
  const ticketCentavos = pedidos > 0 ? centavos(Math.round(faturamentoCentavos / pedidos)) : ZERO;
  const lucroCentavos = opcoes.veCusto
    ? calcularLucro({
        totalCentavos: faturamentoCentavos,
        custoCentavos: custoTotalCentavos,
        taxaCentavos: taxaTotalCentavos,
        comissaoCentavos: comissaoTotalCentavos,
      })
    : null;

  return {
    faturamentoCentavos,
    semRegraCentavos,
    ticketCentavos,
    pedidos,
    itens: itensQtd,
    lucroCentavos,
  };
}
