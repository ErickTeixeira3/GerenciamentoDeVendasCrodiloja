// A venda gravada → a venda listada no histórico (F13-T06, AF-25). Os casos vieram do teste dos conversores do
// formato da tela (os do custo do item, do instante gravado, dos textos gravados e da venda cancelada), agora sobre a
// `VendaListada`; os das conversões v1 foram com elas para os testes de `scripts/migrations/lib/v1/`.
import { describe, expect, it } from 'vitest';

import { idDaTela, instanteGravado, primeiroTexto } from './documentoGravado';
import { centavos } from '@plataforma/dominio/dinheiro';
import { custoDoItemV2, enriquecerVendaParaHistorico } from './vendaDoHistorico';

describe('vendaDoHistorico e documentoGravado', () => {
  it('textos e ids gravados', () => {
    expect(primeiroTexto('', '  ', ' a ', 'b')).toBe('a');
    expect(primeiroTexto(null, '')).toBe('');
    expect(idDaTela(' c1 ')).toBe('c1');
    expect(idDaTela('')).toBeNull();
  });

  it('o custo do item: o da venda, senão o do produto na época, senão o de hoje', () => {
    const t1 = new Date('2026-12-01T10:00:00Z');
    const t2 = new Date('2026-12-10T10:00:00Z');
    // Os custos do produto como o catálogo os dá, por variante (F14-T07.a, D-104).
    const custoProduto = new Map([
      [
        'p1',
        {
          custoCentavos: centavos(1200),
          historico: [
            { desde: t1, custoCentavos: centavos(900) },
            { desde: t2, custoCentavos: centavos(1200) },
          ],
        },
      ],
    ]);
    expect(
      custoDoItemV2(
        { produtoId: 'p1', varianteId: 'p1' },
        { itens: [{ varianteId: 'p1', custoUnitarioCentavos: 800 }] },
        custoProduto,
      ),
    ).toBe(800);
    expect(
      custoDoItemV2({ produtoId: 'p1', varianteId: 'p1' }, null, custoProduto, new Date('2026-12-05T10:00:00Z')),
    ).toBe(900);
    expect(custoDoItemV2({ produtoId: 'p1', varianteId: 'p1' }, null, custoProduto)).toBe(1200);

    expect(instanteGravado({ toDate: () => t1 })).toEqual(t1);
    expect(instanteGravado({ seconds: 1000 })).toEqual(new Date(1_000_000));
    expect(instanteGravado('x')).toBeNull();
  });

  it('a venda cancelada chega ao histórico com a situação, o motivo, a regra e o custo dos itens', () => {
    const t2 = new Date('2026-12-10T10:00:00Z');
    const venda = enriquecerVendaParaHistorico(
      'v1',
      {
        origemId: 'o1',
        origemNome: 'Feira',
        depositoId: 'd1',
        depositoNome: 'Loja',
        contextoPreco: { regra: { id: 'o1', versao: 1 }, promocoes: [], pagamentos: null },
        vendedorNome: 'Maria',
        vendedorUid: 'u1',
        registradaEm: { toDate: () => t2 },
        appVersao: '1.0.0',
        codigo: 'V1',
        versao: 2,
        status: 'cancelada',
        cancelamento: { em: t2, porUid: 'u1', motivo: 'Erro' },
        totalCentavos: 3500,
        itens: [
          {
            produtoId: 'p1',
            nome: 'Camiseta',
            quantidade: 2,
            precoTabelaCentavos: 2500,
            precoUnitarioCentavos: 2000,
            origemPreco: 'REGRA_CATEGORIA',
            categoriaId: 'c1',
            categoriaNome: 'Roupas',
            colecaoId: '',
            subtotalCentavos: 4000,
            descontoAlocadoCentavos: 500,
            totalCentavos: 3500,
          },
        ],
      },
      () => 900,
    );
    expect(venda).toMatchObject({
      id: 'v1',
      versao: 2,
      status: 'cancelada',
      registradaEm: t2,
      cancelamento: { motivo: 'Erro' },
      contextoPreco: { regra: { id: 'o1' } },
      totalCentavos: 3500,
    });
    // Os padrões das vendas antigas: a variante do produto, a versão 1, `simples`, `un` e `null` sem coleção.
    expect(venda.itens[0]).toEqual({
      produtoId: 'p1',
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Camiseta',
      varianteDescricao: '',
      categoriaId: 'c1',
      categoriaNome: 'Roupas',
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 2,
      precoTabelaCentavos: 2500,
      precoUnitarioCentavos: 2000,
      origemPreco: 'REGRA_CATEGORIA',
      subtotalCentavos: 4000,
      descontoAlocadoCentavos: 500,
      totalCentavos: 3500,
      custoUnitarioCentavos: 900,
    });
  });
});
