// Teste diferencial do "sem regra" (F11-T06; AF-07, AF-38, D-68, VENHIS-05): os KPIs do histórico pelos resumos do
// dia (o caminho dos filtros simples, F9-T02) e pelo cálculo local das vendas (o dos filtros combinados) dão os mesmos
// números, em vendas v2 sintéticas geradas pelo fast-check (sem dados reais): regra mais barata, mais cara ou nenhuma,
// brinde de R$ 0, desconto até 100%, itens sem categoria ou coleção e vendas canceladas.
// Cada caminho roda como no app: o resumo é montado pelos incrementos do contribuidor do lote (`diferencaDoResumo`,
// com o cancelamento depois do registro) e lido pelo leitor do repositório (`resumoDeDados`); o cálculo local recebe
// as vendas ativas na forma da consulta (`enriquecerVendaParaHistorico`), filtradas pelo retrato gravado.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  agregarResumosPorEstrategia,
  diferencaDoResumo,
  escolherEstrategiaDeIndicadores,
  resumoDeDados,
  type DeltasDoResumo,
  type VendaParaResumo,
} from '../../../src/modulos/relatorios/publico/dominio';
import {
  calcularIndicadoresDoHistorico,
  filtrarVendasGravadas,
  TODAS_AS_ORIGENS,
  type VendaDoHistorico,
} from '../../../src/modulos/vendas/publico/dominio';
import { enriquecerVendaParaHistorico } from '../../../src/modulos/vendas/publico/infra';
import { alocarPeloMaiorResto } from '../../../src/plataforma/dominio/dinheiro';

const FUSO = 'America/Sao_Paulo';

const linha = fc.record({
  categoriaId: fc.constantFrom<string | null>('blusas', 'saias', null),
  colecaoId: fc.constantFrom<string | null>('verao', 'inverno', null),
  quantidade: fc.integer({ min: 1, max: 4 }),
  tabela: fc.integer({ min: 0, max: 20_000 }),
  // O preço praticado: o de tabela (sem regra), um brinde de R$ 0 ou qualquer outro (regra mais barata ou mais cara).
  praticado: fc.oneof(fc.constant<'tabela'>('tabela'), fc.constant(0), fc.integer({ min: 0, max: 25_000 })),
});

const gerada = fc.record({
  linhas: fc.array(linha, { minLength: 1, maxLength: 4 }),
  descontoPct: fc.oneof(fc.constant(0), fc.integer({ min: 0, max: 100 })),
  origemId: fc.constantFrom('feira', 'loja'),
  cancelada: fc.integer({ min: 0, max: 5 }).map((n) => n === 0),
  dia: fc.integer({ min: 0, max: 2 }),
});

type Gerada = typeof gerada extends fc.Arbitrary<infer G> ? G : never;

/** A venda v2 gravada: subtotal pelo preço praticado, o desconto alocado pelo maior resto e o total de cada linha. */
function vendaV2(g: Gerada, n: number) {
  const base = g.linhas.map((l) => {
    const unitario = l.praticado === 'tabela' ? l.tabela : l.praticado;
    return { ...l, unitario, subtotal: unitario * l.quantidade };
  });
  const subtotal = base.reduce((t, l) => t + l.subtotal, 0);
  const desconto = Math.floor((subtotal * g.descontoPct) / 100);
  const alocados = alocarPeloMaiorResto(
    desconto,
    base.map((l) => l.subtotal),
  );
  const itens = base.map((l, i) => ({
    produtoId: `p${n}-${i}`,
    varianteId: `p${n}-${i}`,
    nome: `Produto ${i}`,
    categoriaId: l.categoriaId,
    colecaoId: l.colecaoId,
    quantidade: l.quantidade,
    precoTabelaCentavos: l.tabela,
    precoUnitarioCentavos: l.unitario,
    subtotalCentavos: l.subtotal,
    descontoAlocadoCentavos: alocados[i] ?? 0,
    totalCentavos: l.subtotal - (alocados[i] ?? 0),
    custoUnitarioCentavos: 0,
  }));
  const venda = {
    codigo: `V${n}`,
    status: 'ativa',
    registradaEm: new Date(Date.UTC(2026, 11, 15 + g.dia, 15)),
    vendedorUid: 'u1',
    vendedorNome: 'Vendedor',
    origemId: g.origemId,
    edicaoId: null,
    depositoId: 'd1',
    pagamentos: [{ forma: 'pix', valorCentavos: subtotal - desconto, parcelas: 1, transacao: null }],
    itens,
    subtotalCentavos: subtotal,
    descontoCentavos: desconto,
    totalCentavos: subtotal - desconto,
    taxaCentavos: 0,
    comissaoCentavos: 0,
    itensQtd: itens.reduce((t, i) => t + i.quantidade, 0),
    categoriaIds: [...new Set(itens.flatMap((i) => (i.categoriaId ? [i.categoriaId] : [])))],
    colecaoIds: [...new Set(itens.flatMap((i) => (i.colecaoId ? [i.colecaoId] : [])))],
    semCategoria: itens.some((i) => i.categoriaId === null),
    semColecao: itens.some((i) => i.colecaoId === null),
  };
  return venda satisfies VendaParaResumo;
}

/** Os incrementos aplicados como o Firestore faria (`merge` + `increment`). */
function aplicar(doc: Record<string, unknown>, deltas: DeltasDoResumo): Record<string, unknown> {
  for (const [campo, d] of Object.entries(deltas)) {
    if (typeof d === 'number') doc[campo] = ((doc[campo] as number | undefined) ?? 0) + d;
    else doc[campo] = aplicar((doc[campo] as Record<string, unknown> | undefined) ?? {}, d);
  }
  return doc;
}

function resumosDasVendas(geradas: readonly Gerada[]) {
  const dias = new Map<string, Record<string, unknown>>();
  const somar = (anterior: VendaParaResumo | null, nova: VendaParaResumo) => {
    for (const { dia, deltas } of diferencaDoResumo(anterior, nova, FUSO))
      dias.set(dia, aplicar(dias.get(dia) ?? {}, deltas));
  };
  geradas.forEach((g, n) => {
    const venda = vendaV2(g, n);
    somar(null, venda);
    if (g.cancelada) somar(venda, { ...venda, status: 'cancelada' });
  });
  return [...dias.values()].map((d) => resumoDeDados(JSON.parse(JSON.stringify(d)) as Record<string, unknown>));
}

const FILTROS = [
  { origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: [] },
  { origemId: 'feira', categorias: [], colecoes: [] },
  { origemId: TODAS_AS_ORIGENS, categorias: ['blusas'], colecoes: [] },
  { origemId: TODAS_AS_ORIGENS, categorias: ['blusas', 'saias'], colecoes: [] },
  { origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: ['verao'] },
  { origemId: TODAS_AS_ORIGENS, categorias: [], colecoes: ['verao', 'inverno'] },
] as const;

describe('diferencial: "sem regra" pelos resumos e pelo cálculo local (F11-T06)', () => {
  it('os dois caminhos dão o mesmo faturamento, "sem regra", itens e pedidos, em cada filtro dos resumos', () => {
    fc.assert(
      fc.property(fc.array(gerada, { minLength: 1, maxLength: 12 }), (geradas) => {
        const resumos = resumosDasVendas(geradas);
        const ativas = geradas
          .map((g, n) => ({ g, venda: vendaV2(g, n) }))
          .filter(({ g }) => !g.cancelada)
          .map(({ venda }, n) => enriquecerVendaParaHistorico(`v${n}`, venda, () => 0) as VendaDoHistorico);
        for (const f of FILTROS) {
          const estrategia = escolherEstrategiaDeIndicadores(f);
          if (estrategia.modo === 'local') throw new Error(`o filtro ${JSON.stringify(f)} não usa os resumos`);
          const pelosResumos = agregarResumosPorEstrategia(resumos, estrategia);
          const filtradas = filtrarVendasGravadas(ativas, { ...f, inicio: '', fim: '' });
          const local = calcularIndicadoresDoHistorico(filtradas, f, { veCusto: false });
          // Com mais de uma categoria ou coleção, a venda conta em cada fatia: os pedidos vêm do `count()` do servidor.
          const comparavel = (k: {
            faturamentoCentavos: number;
            semRegraCentavos: number;
            itens: number;
            pedidos: number;
          }) => ({
            filtro: f,
            faturamento: k.faturamentoCentavos,
            semRegra: k.semRegraCentavos,
            itens: k.itens,
            pedidos: estrategia.precisaCountServidor ? null : k.pedidos,
          });
          expect(comparavel(pelosResumos)).toEqual(comparavel(local));
        }
      }),
      { numRuns: 500 },
    );
  });
});
