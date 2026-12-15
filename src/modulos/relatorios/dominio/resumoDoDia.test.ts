// Resumo do dia (F6-T10.b; D-68, M11): o quanto a venda soma, a cancelada só em `canceladas`, as fatias de categoria
// e coleção só com os próprios itens, o dia no fuso da loja e a diferença da edição e do cancelamento.
import { describe, expect, it } from 'vitest';

import {
  diaDoResumo,
  diferencaDoResumo,
  resumoVazio,
  somarVendaNoResumo,
  type DeltasDoResumo,
  type ResumoDoDia,
  type VendaParaResumo,
} from './resumoDoDia';

const FUSO = 'America/Sao_Paulo';

const item = (
  categoriaId: string | null,
  colecaoId: string | null,
  quantidade: number,
  tabela: number,
  total: number,
): VendaParaResumo['itens'][number] => ({
  categoriaId,
  colecaoId,
  quantidade,
  precoTabelaCentavos: tabela,
  totalCentavos: total,
});

const VENDA: VendaParaResumo = {
  status: 'ativa',
  registradaEm: new Date('2026-12-15T15:00:00Z'),
  vendedorUid: 'u1',
  origemId: 'feira',
  edicaoId: null,
  pagamentos: [{ forma: 'pix' }],
  itens: [item('blusas', 'verao', 2, 5000, 7000), item(null, null, 1, 3000, 2700)],
  subtotalCentavos: 10500,
  descontoCentavos: 800,
  totalCentavos: 9700,
  taxaCentavos: 100,
  comissaoCentavos: 970,
  itensQtd: 3,
};

/** Aplica os incrementos num resumo (como o Firestore faria com `increment`), para conferir a soma. */
function aplicar(resumo: Record<string, unknown>, deltas: DeltasDoResumo): Record<string, unknown> {
  for (const [campo, d] of Object.entries(deltas)) {
    if (typeof d === 'number') resumo[campo] = ((resumo[campo] as number | undefined) ?? 0) + d;
    else resumo[campo] = aplicar((resumo[campo] as Record<string, unknown> | undefined) ?? {}, d);
  }
  return resumo;
}
/** O resumo das vendas, sem os mapas vazios (que o contribuidor nunca cria). */
function doResumo(vendas: readonly VendaParaResumo[]): Partial<ResumoDoDia> {
  const r = vendas.reduce((t, v) => somarVendaNoResumo(t, v), resumoVazio());
  return Object.fromEntries(
    Object.entries(r).filter(([c, v]) => !c.startsWith('por') || Object.keys(v as object).length > 0),
  );
}

describe('resumo do dia', () => {
  it('soma a venda ativa em tudo, com as fatias de categoria e coleção só dos itens delas (M11)', () => {
    const r = somarVendaNoResumo(resumoVazio(), VENDA);
    expect(r).toMatchObject({
      vendas: 1,
      canceladas: 0,
      itensQtd: 3,
      subtotalCentavos: 10500,
      subtotalTabelaCentavos: 13000,
      descontoCentavos: 800,
      totalCentavos: 9700,
      taxaCentavos: 100,
      comissaoCentavos: 970,
    });
    const daVenda = { vendas: 1, itensQtd: 3, totalCentavos: 9700, subtotalTabelaCentavos: 13000 };
    expect(r.porOrigem).toEqual({ feira: daVenda });
    expect(r.porPagamento).toEqual({ pix: daVenda });
    expect(r.porVendedor).toEqual({ u1: daVenda });
    expect(r.porEdicao).toEqual({});
    expect(r.porCategoria).toEqual({
      blusas: { vendas: 1, itensQtd: 2, totalCentavos: 7000, subtotalTabelaCentavos: 10000 },
    });
    expect(r.porColecao).toEqual({
      verao: { vendas: 1, itensQtd: 2, totalCentavos: 7000, subtotalTabelaCentavos: 10000 },
    });
    expect(r.semCategoria).toEqual({ vendas: 1, itensQtd: 1, totalCentavos: 2700, subtotalTabelaCentavos: 3000 });
    expect(r.semColecao).toEqual(r.semCategoria);
  });

  it('a cancelada só conta em canceladas; a edição, quando existe, ganha a fatia dela; sem pagamento, sem fatia', () => {
    const r = somarVendaNoResumo(somarVendaNoResumo(resumoVazio(), { ...VENDA, status: 'cancelada' }), {
      ...VENDA,
      edicaoId: 'ed1',
      pagamentos: [],
    });
    expect(r.canceladas).toBe(1);
    expect(r.vendas).toBe(1);
    expect(Object.keys(r.porEdicao)).toEqual(['ed1']);
    expect(r.porPagamento).toEqual({});
  });

  it('o dia é o do registro no fuso da loja', () => {
    const tarde = { registradaEm: new Date('2027-01-01T02:30:00Z') }; // 23h30 de 31/12 em São Paulo
    expect(diaDoResumo(tarde, FUSO)).toBe('2026-12-31');
    expect(diaDoResumo(tarde, 'UTC')).toBe('2027-01-01');
  });

  it('registro: a diferença é a venda inteira, com zero nos campos fixos e sem mapa vazio', () => {
    const [d, ...resto] = diferencaDoResumo(null, VENDA, FUSO);
    expect(resto).toEqual([]);
    expect(d?.dia).toBe('2026-12-15');
    expect(d?.deltas).toMatchObject({ canceladas: 0, semCategoria: { vendas: 1 }, semColecao: { vendas: 1 } });
    expect(d?.deltas).not.toHaveProperty('porEdicao');
    expect(aplicar({}, d?.deltas ?? {})).toMatchObject({
      vendas: 1,
      totalCentavos: 9700,
      porOrigem: { feira: { vendas: 1 } },
    });
  });

  it('edição e cancelamento: depois dos incrementos, o resumo é o das vendas como estão (invariante 7)', () => {
    const outra: VendaParaResumo = {
      ...VENDA,
      vendedorUid: 'u2',
      origemId: 'loja',
      itens: [item('saias', null, 1, 4000, 4000)],
      itensQtd: 1,
      subtotalCentavos: 4000,
      descontoCentavos: 0,
      totalCentavos: 4000,
      taxaCentavos: 0,
      comissaoCentavos: 0,
    };
    const editada: VendaParaResumo = {
      ...VENDA,
      origemId: 'loja',
      pagamentos: [{ forma: 'dinheiro' }],
      itens: [item('blusas', 'verao', 1, 5000, 4500)],
      itensQtd: 1,
      subtotalCentavos: 5000,
      descontoCentavos: 500,
      totalCentavos: 4500,
      comissaoCentavos: 450,
    };
    const cancelada: VendaParaResumo = { ...editada, status: 'cancelada' };
    const resumo: Record<string, unknown> = {};
    for (const [anterior, nova] of [
      [null, VENDA],
      [null, outra],
      [VENDA, editada],
    ] as const)
      for (const d of diferencaDoResumo(anterior, nova, FUSO)) aplicar(resumo, d.deltas);
    expect(resumo).toMatchObject(doResumo([editada, outra]));
    for (const d of diferencaDoResumo(editada, cancelada, FUSO)) aplicar(resumo, d.deltas);
    expect(resumo).toMatchObject(doResumo([cancelada, outra]));
    // O que zerou fica em zero (o Firestore não apaga campo por incremento).
    expect((resumo['porOrigem'] as Record<string, unknown>)['feira']).toEqual({
      vendas: 0,
      itensQtd: 0,
      totalCentavos: 0,
      subtotalTabelaCentavos: 0,
    });
  });

  it('operação sem efeito no resumo (mesmos totais) não gera incremento; dias diferentes geram dois', () => {
    expect(diferencaDoResumo(VENDA, { ...VENDA }, FUSO)).toEqual([]);
    const outroDia = { ...VENDA, registradaEm: new Date('2026-12-16T15:00:00Z') };
    expect(diferencaDoResumo(VENDA, outroDia, FUSO).map((d) => d.dia)).toEqual(['2026-12-15', '2026-12-16']);
  });
});
