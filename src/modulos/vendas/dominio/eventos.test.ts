import { describe, expect, it } from 'vitest';

import {
  EVENTOS_DE_VENDAS,
  itensEmTextoV1,
  VENDA_CANCELADA,
  VENDA_EDITADA,
  VENDA_REGISTRADA,
  vendaEditadaDeV1,
  vendaRegistradaDeV1,
} from './eventos';

const REGISTRADA = {
  valorTotal: 90,
  subtotal: 100,
  desconto: 10,
  naturezaDesconto: 'MANUAL',
  formaPagamento: 'pix',
  eventoNome: 'Feira',
};

describe('eventos da venda (v1, no formato de auditoria de hoje)', () => {
  it('VendaRegistrada: total e desconto com vírgula; sem desconto, só o total', () => {
    expect(VENDA_REGISTRADA.criar('v1', REGISTRADA).auditoriaV1).toEqual({
      acao: 'CRIACAO',
      detalhes: 'Venda criada no PDV (Total: R$ 90,00 | Desc: R$ 10,00 [MANUAL])',
      alteracoes: REGISTRADA,
    });
    const semDesconto = { ...REGISTRADA, valorTotal: 12.5, desconto: 0, naturezaDesconto: 'NENHUM' };
    expect(VENDA_REGISTRADA.criar('v1', semDesconto).auditoriaV1.detalhes).toBe(
      'Venda criada no PDV (Total: R$ 12,50)',
    );
  });

  it('VendaEditada: resumo na ordem de hoje; sem mudança, só "Venda editada"', () => {
    const tudo = {
      valorTotal: { de: 10, para: 12.5 },
      desconto: { de: 0, para: 1 },
      formaPagamento: { de: 'pix', para: 'dinheiro' },
      eventoNome: { de: 'Feira', para: 'Loja' },
      itens: { de: '1x A', para: '2x A' },
    };
    expect(VENDA_EDITADA.criar('v1', tudo).auditoriaV1).toEqual({
      acao: 'EDICAO',
      detalhes:
        'Venda editada (total: R$ 10,00 -> R$ 12,50 | desconto: R$ 0,00 -> R$ 1,00 | pagamento: pix -> dinheiro | ' +
        'origem: Feira -> Loja | itens alterados)',
      alteracoes: tudo,
    });
    expect(VENDA_EDITADA.criar('v1', {}).auditoriaV1).toEqual({
      acao: 'EDICAO',
      detalhes: 'Venda editada',
      alteracoes: {},
    });
  });

  it('VendaCancelada: o texto de hoje, sem alterações', () => {
    expect(VENDA_CANCELADA.criar('v1', {}).auditoriaV1).toEqual({
      acao: 'CANCELAMENTO',
      detalhes: 'Venda cancelada/excluída em tela (estoque estornado, registro mantido no banco)',
    });
    expect(EVENTOS_DE_VENDAS.map((e) => `${e.tipo}@${e.versao}:${e.dono}`)).toEqual([
      'VendaRegistrada@1:vendas',
      'VendaEditada@1:vendas',
      'VendaCancelada@1:vendas',
    ]);
  });
});

describe('vendaRegistradaDeV1', () => {
  it('lê os dados do documento da venda como o createSale de hoje', () => {
    expect(vendaRegistradaDeV1({ ...REGISTRADA, auditoriaDesconto: { natureza: 'MANUAL' } })).toEqual(REGISTRADA);
    expect(vendaRegistradaDeV1({ valorTotal: '12.5', desconto: 2 })).toEqual({
      valorTotal: 12.5,
      subtotal: 12.5,
      desconto: 2,
      naturezaDesconto: 'NAO_ESPECIFICADO',
      formaPagamento: 'pix',
      eventoNome: '',
    });
    expect(vendaRegistradaDeV1({ auditoriaDesconto: null })).toMatchObject({
      valorTotal: 0,
      subtotal: 0,
      naturezaDesconto: 'NENHUM',
    });
  });
});

describe('vendaEditadaDeV1', () => {
  it('registra só o que mudou, com os itens em texto', () => {
    const original = { valorTotal: 10, desconto: 0, formaPagamento: 'pix', eventoNome: 'Feira', itens: [] };
    expect(vendaEditadaDeV1(original, { ...original })).toEqual({});
    expect(vendaEditadaDeV1({}, { valorTotal: 2, formaPagamento: 'pix' })).toEqual({
      valorTotal: { de: 0, para: 2 },
      formaPagamento: { de: '', para: 'pix' },
    });
    expect(
      itensEmTextoV1([
        { quantidade: 2, nome: 'Brinco', precoUnitario: 12.5 },
        { quantidade: 1, nome: 'X' },
      ]),
    ).toBe('2x Brinco (R$ 12,50), 1x X (R$ 0,00)');
    expect(itensEmTextoV1(null)).toBe('');
  });
});
