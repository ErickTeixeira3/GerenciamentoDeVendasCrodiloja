// Resumo do dia da loja (F6-T10.b; D-68, M11; plano §5.2 `Resumos/{AAAA-MM-DD}` e §5.3 invariante 7). Função pura:
// o quanto uma venda v2 soma no resumo do dia dela, e a diferença entre a venda antes e depois de uma operação, que o
// contribuidor do lote incrementa. A M016 e o `audit:invariantes` (scripts) somam as vendas pela mesma regra.
// Regra:
// - a venda ativa soma em tudo; a cancelada só em `canceladas`;
// - `subtotalTabelaCentavos` é o preço de tabela vezes a quantidade;
// - `semRegraCentavos` é o "faturamento sem regra" (VENHIS-05), pela mesma conta do histórico (`semRegra.ts` de
//   vendas; F11-T06, AF-07): a da venda inteira nos totais e nas fatias da venda, e a soma das linhas nas fatias de
//   categoria e de coleção;
// - cada fatia (`por*`) conta 1 venda e soma os itens, o total, o subtotal de tabela e o "sem regra" da venda;
// - nas fatias de categoria e de coleção entram só os itens daquela categoria ou coleção (M11); os sem uma ou outra
//   vão para `semCategoria` e `semColecao`, também contando 1 venda;
// - o dia é o do `registradaEm`, no fuso da loja; a edição e o cancelamento mudam o resumo do dia da venda.
import { semRegraDaLinha, semRegraDaVenda } from '@modulos/vendas/publico/dominio';
import { diaNoFuso } from '@plataforma/dominio/datas';

/** O que o resumo lê da venda v2 (a venda de `vendas` cabe aqui). */
export interface VendaParaResumo {
  readonly status: string;
  readonly registradaEm: Date;
  readonly vendedorUid: string;
  readonly origemId: string;
  readonly edicaoId: string | null;
  readonly pagamentos: readonly { readonly forma: string }[];
  readonly itens: readonly {
    readonly categoriaId: string | null;
    readonly colecaoId: string | null;
    readonly quantidade: number;
    readonly precoTabelaCentavos: number;
    /** O preço praticado vezes a quantidade, antes do desconto. */
    readonly subtotalCentavos: number;
    readonly totalCentavos: number;
  }[];
  readonly subtotalCentavos: number;
  readonly descontoCentavos: number;
  readonly totalCentavos: number;
  readonly taxaCentavos: number;
  readonly comissaoCentavos: number;
  readonly itensQtd: number;
}

export interface FatiaDoResumo {
  vendas: number;
  itensQtd: number;
  totalCentavos: number;
  subtotalTabelaCentavos: number;
  semRegraCentavos: number;
}

export interface ResumoDoDia {
  vendas: number;
  canceladas: number;
  itensQtd: number;
  subtotalCentavos: number;
  subtotalTabelaCentavos: number;
  semRegraCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  taxaCentavos: number;
  comissaoCentavos: number;
  porOrigem: Record<string, FatiaDoResumo>;
  porEdicao: Record<string, FatiaDoResumo>;
  porPagamento: Record<string, FatiaDoResumo>;
  porCategoria: Record<string, FatiaDoResumo>;
  porColecao: Record<string, FatiaDoResumo>;
  porVendedor: Record<string, FatiaDoResumo>;
  semCategoria: FatiaDoResumo;
  semColecao: FatiaDoResumo;
}

const CAMPOS_DE_TOTAL = [
  'vendas',
  'canceladas',
  'itensQtd',
  'subtotalCentavos',
  'subtotalTabelaCentavos',
  'semRegraCentavos',
  'descontoCentavos',
  'totalCentavos',
  'taxaCentavos',
  'comissaoCentavos',
] as const;
const MAPAS = ['porOrigem', 'porEdicao', 'porPagamento', 'porCategoria', 'porColecao', 'porVendedor'] as const;
const CAMPOS_DA_FATIA = ['vendas', 'itensQtd', 'totalCentavos', 'subtotalTabelaCentavos', 'semRegraCentavos'] as const;

export const fatiaVazia = (): FatiaDoResumo => ({
  vendas: 0,
  itensQtd: 0,
  totalCentavos: 0,
  subtotalTabelaCentavos: 0,
  semRegraCentavos: 0,
});

export function resumoVazio(): ResumoDoDia {
  return {
    vendas: 0,
    canceladas: 0,
    itensQtd: 0,
    subtotalCentavos: 0,
    subtotalTabelaCentavos: 0,
    semRegraCentavos: 0,
    descontoCentavos: 0,
    totalCentavos: 0,
    taxaCentavos: 0,
    comissaoCentavos: 0,
    porOrigem: {},
    porEdicao: {},
    porPagamento: {},
    porCategoria: {},
    porColecao: {},
    porVendedor: {},
    semCategoria: fatiaVazia(),
    semColecao: fatiaVazia(),
  };
}

const somarNaFatia = (destino: FatiaDoResumo, f: FatiaDoResumo, sinal: number) => {
  for (const c of CAMPOS_DA_FATIA) destino[c] += sinal * f[c];
};
const somarNoMapa = (mapa: Record<string, FatiaDoResumo>, id: string, f: FatiaDoResumo, sinal = 1) =>
  somarNaFatia((mapa[id] ??= fatiaVazia()), f, sinal);

/** Dia do resumo de uma venda: o do `registradaEm`, no fuso da loja. */
export const diaDoResumo = (venda: Pick<VendaParaResumo, 'registradaEm'>, fusoHorario: string): string =>
  diaNoFuso(venda.registradaEm, fusoHorario);

/** Soma a venda (`sinal` 1) ou a tira (`sinal` −1) do resumo, no lugar. */
export function somarVendaNoResumo(resumo: ResumoDoDia, venda: VendaParaResumo, sinal = 1): ResumoDoDia {
  if (venda.status === 'cancelada') {
    resumo.canceladas += sinal;
    return resumo;
  }
  const tabela = (i: VendaParaResumo['itens'][number]) => i.precoTabelaCentavos * i.quantidade;
  const subtotalTabelaCentavos = venda.itens.reduce((t, i) => t + tabela(i), 0);
  const linha = (i: VendaParaResumo['itens'][number]) => ({
    tabelaCentavos: tabela(i),
    praticadoCentavos: i.subtotalCentavos,
    totalCentavos: i.totalCentavos,
  });
  const semRegraCentavos = semRegraDaVenda(venda.totalCentavos, venda.itens.map(linha));
  resumo.vendas += sinal;
  resumo.itensQtd += sinal * venda.itensQtd;
  resumo.subtotalCentavos += sinal * venda.subtotalCentavos;
  resumo.subtotalTabelaCentavos += sinal * subtotalTabelaCentavos;
  resumo.semRegraCentavos += sinal * semRegraCentavos;
  resumo.descontoCentavos += sinal * venda.descontoCentavos;
  resumo.totalCentavos += sinal * venda.totalCentavos;
  resumo.taxaCentavos += sinal * venda.taxaCentavos;
  resumo.comissaoCentavos += sinal * venda.comissaoCentavos;

  const daVenda: FatiaDoResumo = {
    vendas: 1,
    itensQtd: venda.itensQtd,
    totalCentavos: venda.totalCentavos,
    subtotalTabelaCentavos,
    semRegraCentavos,
  };
  somarNoMapa(resumo.porOrigem, venda.origemId, daVenda, sinal);
  if (venda.edicaoId !== null) somarNoMapa(resumo.porEdicao, venda.edicaoId, daVenda, sinal);
  const forma = venda.pagamentos[0]?.forma;
  if (forma !== undefined) somarNoMapa(resumo.porPagamento, forma, daVenda, sinal);
  somarNoMapa(resumo.porVendedor, venda.vendedorUid, daVenda, sinal);

  for (const [campo, mapa, sem] of [
    ['categoriaId', 'porCategoria', 'semCategoria'],
    ['colecaoId', 'porColecao', 'semColecao'],
  ] as const) {
    const grupos = new Map<string | null, FatiaDoResumo>();
    for (const i of venda.itens) {
      const id = i[campo];
      const f = grupos.get(id) ?? { ...fatiaVazia(), vendas: 1 };
      f.itensQtd += i.quantidade;
      f.totalCentavos += i.totalCentavos;
      f.subtotalTabelaCentavos += tabela(i);
      f.semRegraCentavos += semRegraDaLinha(linha(i));
      grupos.set(id, f);
    }
    for (const [id, f] of grupos) {
      if (id === null) somarNaFatia(resumo[sem], f, sinal);
      else somarNoMapa(resumo[mapa], id, f, sinal);
    }
  }
  return resumo;
}

/**
 * Os incrementos de um resumo: só os campos diferentes de zero, com os mapas aninhados. A fatia que muda vai com todos
 * os campos, zeros incluídos (AF-38): a primeira venda de R$ 0 de uma categoria no dia cria a fatia completa.
 */
export type DeltasDoResumo = { readonly [campo: string]: number | DeltasDoResumo };

function semZeros(resumo: ResumoDoDia): DeltasDoResumo {
  const deltas: Record<string, number | DeltasDoResumo> = {};
  const fatia = (f: FatiaDoResumo) => {
    const d: Record<string, number> = {};
    if (CAMPOS_DA_FATIA.some((c) => f[c] !== 0)) for (const c of CAMPOS_DA_FATIA) d[c] = f[c];
    return d;
  };
  for (const c of CAMPOS_DE_TOTAL) if (resumo[c] !== 0) deltas[c] = resumo[c];
  for (const m of MAPAS) {
    const mapa: Record<string, DeltasDoResumo> = {};
    for (const [id, f] of Object.entries(resumo[m])) {
      const d = fatia(f);
      if (Object.keys(d).length > 0) mapa[id] = d;
    }
    if (Object.keys(mapa).length > 0) deltas[m] = mapa;
  }
  for (const s of ['semCategoria', 'semColecao'] as const) {
    const d = fatia(resumo[s]);
    if (Object.keys(d).length > 0) deltas[s] = d;
  }
  return deltas;
}

/** Os incrementos de cada dia afetado por uma operação (vazio se nada muda). */
export interface DiferencaDoResumo {
  readonly dia: string;
  readonly deltas: DeltasDoResumo;
}

/**
 * O que a operação muda nos resumos: tira a venda `anterior` (se houver) do dia dela e soma a `nova` no dia dela. Os
 * dias sem mudança ficam de fora. Registro: `anterior` nulo; edição e cancelamento: as duas.
 */
export function diferencaDoResumo(
  anterior: VendaParaResumo | null,
  nova: VendaParaResumo,
  fusoHorario: string,
): DiferencaDoResumo[] {
  const porDia = new Map<string, ResumoDoDia>();
  const doDia = (v: VendaParaResumo) => {
    const dia = diaDoResumo(v, fusoHorario);
    let r = porDia.get(dia);
    if (!r) porDia.set(dia, (r = resumoVazio()));
    return r;
  };
  if (anterior) somarVendaNoResumo(doDia(anterior), anterior, -1);
  somarVendaNoResumo(doDia(nova), nova, 1);
  return [...porDia]
    .map(([dia, r]) => ({ dia, deltas: semZeros(r) }))
    .filter((d) => Object.keys(d.deltas).length > 0)
    .map(({ dia, deltas }) => ({ dia, deltas: comOsCamposFixos(deltas) }));
}

const FATIA_ZERADA: DeltasDoResumo = {
  vendas: 0,
  itensQtd: 0,
  totalCentavos: 0,
  subtotalTabelaCentavos: 0,
  semRegraCentavos: 0,
};

/**
 * Os incrementos com zero nos campos fixos (os totais e as fatias `semCategoria` e `semColecao`): sem leitura, o
 * contribuidor não sabe se o documento do dia existe, e o primeiro incremento do dia já o cria completo. Os mapas
 * `por*` só ganham as chaves que mudam: mapa ausente vale vazio no esquema. Um mapa vazio por `merge` apagaria as
 * chaves que já existem, por isso nunca é enviado.
 */
function comOsCamposFixos(deltas: DeltasDoResumo): DeltasDoResumo {
  const fatia = (campo: 'semCategoria' | 'semColecao') => ({
    ...FATIA_ZERADA,
    ...(deltas[campo] as DeltasDoResumo | undefined),
  });
  return {
    ...deltas,
    ...Object.fromEntries(CAMPOS_DE_TOTAL.map((c) => [c, deltas[c] ?? 0])),
    semCategoria: fatia('semCategoria'),
    semColecao: fatia('semColecao'),
  };
}
