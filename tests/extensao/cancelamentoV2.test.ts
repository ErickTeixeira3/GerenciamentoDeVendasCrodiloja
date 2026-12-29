// Testes de encaixe (DoD-26; F7-T05) passando por `cancelarVendaV2`: duas variantes do mesmo produto (D-51), kit
// (E-11), lotes FEFO (E-13), contribuidores `Resumos` + `caixa` (E-05) e máquina de estados `status` (E-06/E-07).
import { describe, expect, it } from 'vitest';

import { criarTiposDeProdutoV1, type ProdutoParaBaixa } from '@modulos/catalogo/publico/dominio';
import { cancelarVendaV2, registrarVendaV2, type ContribuidorDoLoteDeVendaV2 } from '@modulos/vendas/publico/aplicacao';
import { criarStatusDaVendaV1, type VendaV2 } from '@modulos/vendas/publico/dominio';
import { quantidade } from '@plataforma/dominio/quantidade';
import { criarAmbienteVendaV2, politicasFefoTeste } from '../suporte/ambienteVendaV2';
import { RESTO_DA_VENDA_V2 } from '../suporte/vendaV2';

const VENDA: VendaV2 = {
  ...RESTO_DA_VENDA_V2,
  status: 'ativa',
  registradaEm: new Date('2026-12-15T15:00:00Z'),
  vendedorUid: 'u1',
  origemId: 'feira',
  edicaoId: null,
  depositoId: 'd1',
  pagamentos: [{ forma: 'pix', valorCentavos: 5000, parcelas: 1, transacao: null }],
  itens: [
    {
      produtoId: 'p1',
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Brinco',
      varianteDescricao: '',
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 1,
      precoTabelaCentavos: 5000,
      precoUnitarioCentavos: 5000,
      origemPreco: 'TABELA',
      subtotalCentavos: 5000,
      descontoAlocadoCentavos: 0,
      totalCentavos: 5000,
    },
  ],
  subtotalCentavos: 5000,
  descontoCentavos: 0,
  totalCentavos: 5000,
  taxaCentavos: 0,
  comissaoCentavos: 0,
  itensQtd: 1,
  estoqueAplicado: [],
};

describe('F7-T05 · encaixes passando por cancelarVendaV2 (DoD-26)', () => {
  it('D-51: venda com duas variantes do mesmo produto estorna cada variante separada', async () => {
    const { banco, deps } = criarAmbienteVendaV2();
    const res = registrarVendaV2(deps, {
      ...VENDA,
      itens: [
        { ...VENDA.itens[0]!, produtoId: 'camisa', varianteId: 'camisa-p', varianteDescricao: 'P', quantidade: 2 },
        { ...VENDA.itens[0]!, produtoId: 'camisa', varianteId: 'camisa-g', varianteDescricao: 'G', quantidade: 1 },
      ],
      itensQtd: 3,
    });
    if (!res.ok) throw new Error('falha ao registrar');
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'camisa-p': -2, 'camisa-g': -1 });

    const canc = await cancelarVendaV2(deps, res.valor.id, 'cliente desistiu');
    expect(canc).toEqual({ ok: true, valor: undefined });
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'camisa-p': 0, 'camisa-g': 0 });
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${res.valor.id}`)).toMatchObject({
      status: 'cancelada',
      estoqueAplicado: [],
    });
    expect(banco.ler(`Empresas/emp1/Auditoria/Venda-${res.valor.id}-2`)?.['estoqueDelta']).toEqual([
      { varianteId: 'camisa-p', depositoId: 'd1', loteId: null, delta: 2 },
      { varianteId: 'camisa-g', depositoId: 'd1', loteId: null, delta: 1 },
    ]);
  });

  it('E-11: cancelar kit devolve os componentes aos Estoques e registra estoqueDelta', async () => {
    const tipos = criarTiposDeProdutoV1().registrar('kit', {
      baixa: (p, _v, qtd) =>
        p.componentes.map((c) => ({ varianteId: c.varianteId, quantidade: quantidade(qtd * c.quantidade) })),
    });
    const { banco, deps } = criarAmbienteVendaV2({ tipos });
    const kit: ProdutoParaBaixa = {
      tipo: 'kit',
      controlaEstoque: true,
      componentes: [
        { varianteId: 'comp-a', quantidade: quantidade(2) },
        { varianteId: 'comp-b', quantidade: quantidade(1) },
      ],
    };
    const res = registrarVendaV2(
      deps,
      {
        ...VENDA,
        itens: [{ ...VENDA.itens[0]!, produtoId: 'kit-1', varianteId: 'kit-1', tipoProduto: 'kit', quantidade: 3 }],
        itensQtd: 3,
      },
      new Map([['kit-1', kit]]),
    );
    if (!res.ok) throw new Error('falha ao registrar kit');
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'comp-a': -6, 'comp-b': -3 });

    const canc = await cancelarVendaV2(deps, res.valor.id);
    expect(canc.ok).toBe(true);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'comp-a': 0, 'comp-b': 0 });
    expect(banco.ler(`Empresas/emp1/Auditoria/Venda-${res.valor.id}-2`)?.['estoqueDelta']).toEqual([
      { varianteId: 'comp-a', depositoId: 'd1', loteId: null, delta: 6 },
      { varianteId: 'comp-b', depositoId: 'd1', loteId: null, delta: 3 },
    ]);
  });

  it('E-13: cancelar venda com lotes FEFO devolve exatamente para cada loteId em porLote', async () => {
    const { banco, deps } = criarAmbienteVendaV2({
      politicas: politicasFefoTeste(),
      lotes: {
        controlaLote: (v) => v === 'p1',
        lotesDisponiveis: () => [
          { loteId: 'L2', validade: new Date('2027-03-01'), disponivel: quantidade(5) },
          { loteId: 'L1', validade: new Date('2027-01-01'), disponivel: quantidade(2) },
        ],
        politica: 'fefo',
      },
    });
    const res = registrarVendaV2(deps, {
      ...VENDA,
      itens: [{ ...VENDA.itens[0]!, quantidade: 4, subtotalCentavos: 20000, totalCentavos: 20000 }],
      subtotalCentavos: 20000,
      totalCentavos: 20000,
      pagamentos: [{ forma: 'pix', valorCentavos: 20000, parcelas: 1, transacao: null }],
    });
    if (!res.ok) throw new Error('falha ao registrar lotes');
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porLote']).toEqual({ p1: { L1: -2, L2: -2 } });

    const canc = await cancelarVendaV2(deps, res.valor.id);
    expect(canc.ok).toBe(true);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porLote']).toEqual({ p1: { L1: 0, L2: 0 } });
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${res.valor.id}`)?.['estoqueAplicado']).toEqual([]);
  });

  it('E-05: Resumos e contribuidor de caixa recebem anterior ativa e nova cancelada', async () => {
    const transicoesObservadas: Array<{ anterior: string | null; nova: string }> = [];
    const caixa: ContribuidorDoLoteDeVendaV2 = {
      contribuir: ({ vendaId, anterior, nova }, escritas) => {
        transicoesObservadas.push({ anterior: anterior?.status ?? null, nova: nova.status });
        if (anterior === null) {
          escritas.criar({ colecao: 'loja/Caixas', id: `mov-${vendaId}` }, { valorCentavos: nova.totalCentavos });
        } else if (anterior.status === 'ativa' && nova.status === 'cancelada') {
          escritas.criar(
            { colecao: 'loja/Caixas', id: `estorno-${vendaId}` },
            { valorCentavos: -anterior.totalCentavos },
          );
        }
      },
    };
    const { banco, deps } = criarAmbienteVendaV2({ contribuidoresExtras: { caixa } });
    const res = registrarVendaV2(deps, VENDA);
    if (!res.ok) throw new Error('falha ao registrar');
    expect(banco.ler('Empresas/emp1/Lojas/loja1/Resumos/2026-12-15')).toMatchObject({
      vendas: 1,
      totalCentavos: 5000,
    });
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Caixas/mov-${res.valor.id}`)).toEqual({ valorCentavos: 5000 });

    const canc = await cancelarVendaV2(deps, res.valor.id);
    expect(canc.ok).toBe(true);
    expect(transicoesObservadas).toEqual([
      { anterior: null, nova: 'ativa' },
      { anterior: 'ativa', nova: 'cancelada' },
    ]);
    expect(banco.ler('Empresas/emp1/Lojas/loja1/Resumos/2026-12-15')).toMatchObject({
      vendas: 0,
      totalCentavos: 0,
    });
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Caixas/estorno-${res.valor.id}`)).toEqual({ valorCentavos: -5000 });
  });

  it('E-06/E-07: cancelamento repetido devolve vendas.jaCancelada e status sem transição para cancelada é recusado', async () => {
    const status = criarStatusDaVendaV1().registrar('devolvida', {
      rotulo: 'Devolvida',
      consomeEstoque: false,
      transicoes: [],
      recusaDaEdicao: 'vendas.devolvidaNaoEdita',
    });
    const { banco, deps } = criarAmbienteVendaV2({ status });

    const res = registrarVendaV2(deps, VENDA);
    if (!res.ok) throw new Error('falha ao registrar ativa');
    expect((await cancelarVendaV2(deps, res.valor.id)).ok).toBe(true);
    const segunda = await cancelarVendaV2(deps, res.valor.id);
    expect(segunda.ok ? null : segunda.erro.codigo).toBe('vendas.jaCancelada');
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ p1: 0 });

    const devolvida = registrarVendaV2(deps, { ...VENDA, status: 'devolvida' });
    if (!devolvida.ok) throw new Error('falha ao registrar devolvida');
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ p1: 0 });
    const tentarCancelar = await cancelarVendaV2(deps, devolvida.valor.id);
    expect(tentarCancelar.ok ? null : tentarCancelar.erro.codigo).toBe('vendas.jaCancelada');
  });
});
