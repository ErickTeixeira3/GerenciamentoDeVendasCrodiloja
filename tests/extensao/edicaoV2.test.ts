// Testes de encaixe (DoD-26; F7-T04) passando por `editarVendaV2`: duas variantes do mesmo produto (D-51),
// kit (E-11), lotes FEFO (E-13), contribuidores `Resumos` + `caixa` (E-05) com diferença de edição e o status que não
// edita (E-06, AF-52: até a F14-T06, o teste não conferia nenhuma recusa).
import { describe, expect, it } from 'vitest';

import { criarTiposDeProdutoV1, type ProdutoParaBaixa } from '@modulos/catalogo/publico/dominio';
import { editarVendaV2, registrarVendaV2, type ContribuidorDoLoteDeVendaV2 } from '@modulos/vendas/publico/aplicacao';
import { criarStatusDaVendaV1, type VendaV2 } from '@modulos/vendas/publico/dominio';
import { sucesso } from '@plataforma/dominio/erros';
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

describe('F7-T04 · encaixes passando por editarVendaV2 (DoD-26)', () => {
  it('D-51: editar quantidades de duas variantes do mesmo produto ajusta cada variante em Estoques', async () => {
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

    const ed = await editarVendaV2(deps, res.valor.id, (atual) =>
      sucesso({
        ...atual,
        itens: [
          { ...atual.itens[0]!, quantidade: 1 },
          { ...atual.itens[1]!, quantidade: 3 },
        ],
        itensQtd: 4,
      }),
    );
    expect(ed).toEqual({ ok: true, valor: undefined });
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'camisa-p': -1, 'camisa-g': -3 });
    expect(banco.ler(`Empresas/emp1/Auditoria/Venda-${res.valor.id}-2`)?.['estoqueDelta']).toEqual([
      { varianteId: 'camisa-p', depositoId: 'd1', loteId: null, delta: 1 },
      { varianteId: 'camisa-g', depositoId: 'd1', loteId: null, delta: -2 },
    ]);
  });

  it('E-11: editar quantidade do kit ajusta todos os componentes em Estoques', async () => {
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
    const produtos = new Map([['kit-1', kit]]);
    const res = registrarVendaV2(
      deps,
      {
        ...VENDA,
        itens: [{ ...VENDA.itens[0]!, produtoId: 'kit-1', varianteId: 'kit-1', tipoProduto: 'kit', quantidade: 3 }],
        itensQtd: 3,
      },
      produtos,
    );
    if (!res.ok) throw new Error('falha ao registrar');

    const ed = await editarVendaV2(
      deps,
      res.valor.id,
      (atual) => sucesso({ ...atual, itens: [{ ...atual.itens[0]!, quantidade: 1 }], itensQtd: 1 }),
      { produtos },
    );
    expect(ed.ok).toBe(true);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ 'comp-a': -2, 'comp-b': -1 });
  });

  it('E-13: editar venda com lotes FEFO realoca exatamente entre lotes', async () => {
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
    if (!res.ok) throw new Error('falha ao registrar');

    const ed = await editarVendaV2(deps, res.valor.id, (atual) =>
      sucesso({
        ...atual,
        itens: [{ ...atual.itens[0]!, quantidade: 1, subtotalCentavos: 5000, totalCentavos: 5000 }],
        subtotalCentavos: 5000,
        totalCentavos: 5000,
      }),
    );
    expect(ed.ok).toBe(true);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porLote']).toEqual({ p1: { L1: -1, L2: 0 } });
  });

  it('E-06: o status devolvida, registrado só no teste, recusa a edição pelo registro, sem gravar nada', async () => {
    const status = criarStatusDaVendaV1().registrar('devolvida', {
      rotulo: 'Devolvida',
      consomeEstoque: false,
      transicoes: [],
      recusaDaEdicao: 'vendas.devolvidaNaoEdita',
    });
    const { banco, deps } = criarAmbienteVendaV2({ status });
    const devolvida = registrarVendaV2(deps, { ...VENDA, status: 'devolvida' });
    const ativa = registrarVendaV2(deps, VENDA);
    if (!devolvida.ok || !ativa.ok) throw new Error('falha ao registrar');
    const antes = banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${devolvida.valor.id}`);

    const mudar = (atual: VendaV2) => sucesso({ ...atual, observacoes: 'nova' });
    const recusada = await editarVendaV2(deps, devolvida.valor.id, mudar);
    expect(recusada.ok ? null : recusada.erro.codigo).toBe('vendas.devolvidaNaoEdita');
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Vendas/${devolvida.valor.id}`)).toEqual(antes);
    expect((await editarVendaV2(deps, ativa.valor.id, mudar)).ok).toBe(true);
  });

  it('E-05: Resumos e caixa recebem delta da edição', async () => {
    const caixa: ContribuidorDoLoteDeVendaV2 = {
      contribuir: ({ vendaId, anterior, nova }, escritas) => {
        if (anterior === null) {
          escritas.criar({ colecao: 'loja/Caixas', id: `ed-${vendaId}` }, { saldo: nova.totalCentavos });
        } else {
          escritas.criar(
            { colecao: 'loja/Caixas', id: `delta-${vendaId}` },
            { delta: nova.totalCentavos - anterior.totalCentavos },
          );
        }
      },
    };
    const { banco, deps } = criarAmbienteVendaV2({ contribuidoresExtras: { caixa } });
    const res = registrarVendaV2(deps, VENDA);
    if (!res.ok) throw new Error('falha ao registrar');

    const ed = await editarVendaV2(deps, res.valor.id, (atual) =>
      sucesso({
        ...atual,
        totalCentavos: 7000,
        subtotalCentavos: 7000,
        pagamentos: [{ forma: 'pix', valorCentavos: 7000, parcelas: 1, transacao: null }],
      }),
    );
    expect(ed.ok).toBe(true);
    expect(banco.ler('Empresas/emp1/Lojas/loja1/Resumos/2026-12-15')).toMatchObject({
      vendas: 1,
      totalCentavos: 7000,
    });
    expect(banco.ler(`Empresas/emp1/Lojas/loja1/Caixas/delta-${res.valor.id}`)).toEqual({ delta: 2000 });
  });
});
