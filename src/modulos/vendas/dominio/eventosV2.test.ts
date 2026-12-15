// Cobertura dos eventos derivados da venda v2 (F6-T02.e; DoD-15).
import { describe, expect, it } from 'vitest';

import { RESTO_DA_VENDA_V2 } from '../../../../tests/suporte/vendaV2';
import { formaDaVendaV2, naturezaDosAjustesV2, vendaEditadaDeV2, vendaRegistradaDeV2 } from './eventosV2';
import type { VendaV2 } from './vendaV2';

const vendaBase = (parcial: Partial<VendaV2> = {}): VendaV2 => ({
  ...RESTO_DA_VENDA_V2,
  status: 'ativa',
  registradaEm: new Date('2026-12-15T12:00:00Z'),
  vendedorUid: 'u1',
  origemId: 'o1',
  edicaoId: null,
  depositoId: 'd1',
  pagamentos: [{ forma: 'pix', valorCentavos: 5000, parcelas: 1, transacao: null }],
  itens: [
    {
      produtoId: 'p1',
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Camiseta',
      varianteDescricao: '',
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 2,
      precoTabelaCentavos: 2500,
      precoUnitarioCentavos: 2500,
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
  liquidoCentavos: 5000,
  itensQtd: 2,
  estoqueAplicado: [],
  ...parcial,
});

describe('eventosV2', () => {
  it('naturezaDosAjustesV2 cobre todas as naturezas do checkout@1', () => {
    expect(naturezaDosAjustesV2([], 0)).toBe('NENHUM');
    expect(naturezaDosAjustesV2([{ tipo: 'DESCONTO_REGRA' }], 500)).toBe('REGRA_ORIGEM');
    expect(naturezaDosAjustesV2([{ tipo: 'MANUAL' }], 500)).toBe('MANUAL');
    expect(naturezaDosAjustesV2([{ tipo: 'LEGADO' }], 500)).toBe('MANUAL');
    expect(naturezaDosAjustesV2([{ tipo: 'PROMOCAO' }, { tipo: 'FORMA_PAGAMENTO' }], 500)).toBe('COMBINADO');
    expect(naturezaDosAjustesV2([{ tipo: 'PROMOCAO' }], 500)).toBe('PROMOCAO_AUTOMATICA');
    expect(naturezaDosAjustesV2([{ tipo: 'FORMA_PAGAMENTO' }], 500)).toBe('FORMA_PAGAMENTO');
  });

  it('formaDaVendaV2 devolve a forma do primeiro pagamento ou vazio', () => {
    expect(
      formaDaVendaV2({ pagamentos: [{ forma: 'debito', valorCentavos: 100, parcelas: 1, transacao: null }] }),
    ).toBe('debito');
    expect(formaDaVendaV2({ pagamentos: [] })).toBe('');
  });

  it('vendaRegistradaDeV2 e vendaEditadaDeV2 convertem para o payload v1 em reais', () => {
    const v1 = vendaBase({
      descontoCentavos: 500,
      totalCentavos: 4500,
      ajustes: [
        {
          chave: 'promocao:pr1',
          tipo: 'PROMOCAO',
          refId: 'pr1',
          nome: 'Combo',
          config: null,
          baseCentavos: 5000,
          valorCentavos: 500,
          automatico: true,
        },
      ],
    });
    expect(vendaRegistradaDeV2(v1)).toEqual({
      valorTotal: 45,
      subtotal: 50,
      desconto: 5,
      naturezaDesconto: 'PROMOCAO_AUTOMATICA',
      formaPagamento: 'pix',
      eventoNome: 'Feira',
    });

    const v2 = vendaBase({
      origemNome: 'Loja',
      pagamentos: [{ forma: 'credito', valorCentavos: 6000, parcelas: 1, transacao: null }],
      totalCentavos: 6000,
      descontoCentavos: 0,
    });
    const editada = vendaEditadaDeV2(v1, v2);
    expect(editada.valorTotal).toEqual({ de: 45, para: 60 });
    expect(editada.formaPagamento).toEqual({ de: 'pix', para: 'credito' });
    expect(editada.eventoNome).toEqual({ de: 'Feira', para: 'Loja' });
  });
});
