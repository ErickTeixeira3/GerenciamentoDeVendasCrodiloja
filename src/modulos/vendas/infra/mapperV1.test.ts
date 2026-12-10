import { describe, expect, it } from 'vitest';

import { vendaCanceladaV1, vendaDeV1 } from './mapperV1';

describe('mapper v1 das vendas', () => {
  it('lê o payload de hoje (PDVVEN-25): reais em centavos, origem e itens', () => {
    const venda = vendaDeV1('v1', {
      eventoId: 'o1',
      eventoNome: 'Feira',
      depositoId: 'd1',
      depositoNome: 'Loja',
      formaPagamento: 'pix',
      itens: [
        {
          produtoId: 'p1',
          nome: 'Brinco',
          quantidade: 2,
          precoUnitario: 10.5,
          subtotal: 21,
          categoriaId: 'c1',
          colecaoId: '',
        },
        { produtoId: 'p2', nome: 'Anel', quantidade: '1', precoUnitario: '5' },
      ],
      desconto: 1,
      valorTotal: 25,
      criadoEm: { seconds: 1, nanoseconds: 0 },
    });
    expect(venda).toEqual({
      id: 'v1',
      status: 'ativa',
      versao: 0,
      registradaEm: new Date(1000),
      origemId: 'o1',
      origemNome: 'Feira',
      depositoId: 'd1',
      depositoNome: 'Loja',
      formaPagamento: 'pix',
      itens: [
        {
          produtoId: 'p1',
          nome: 'Brinco',
          quantidade: 2,
          precoUnitarioCentavos: 1050,
          subtotalCentavos: 2100,
          categoriaId: 'c1',
          colecaoId: null,
        },
        {
          produtoId: 'p2',
          nome: 'Anel',
          quantidade: 1,
          precoUnitarioCentavos: 500,
          subtotalCentavos: 500,
          categoriaId: null,
          colecaoId: null,
        },
      ],
      subtotalCentavos: 2600,
      descontoCentavos: 100,
      totalCentavos: 2500,
      observacoes: '',
    });
  });

  it('cancelada por cancelada ou excluido; origemId novo tem prioridade; subtotal gravado', () => {
    expect(vendaCanceladaV1({ excluido: true })).toBe(true);
    expect(vendaCanceladaV1({})).toBe(false);
    expect(vendaDeV1('v', { cancelada: true, origemId: 'n', eventoId: 'a', subtotal: '3', versao: 2 })).toMatchObject({
      status: 'cancelada',
      origemId: 'n',
      subtotalCentavos: 300,
      versao: 2,
      registradaEm: null,
      depositoId: null,
    });
  });
});
