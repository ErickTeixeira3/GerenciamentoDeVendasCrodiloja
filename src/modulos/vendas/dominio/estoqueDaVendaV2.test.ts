// Cobertura do domínio de estoque da venda v2 (F6-T02.e; DoD-15).
import { describe, expect, it } from 'vitest';

import type { ProdutoParaBaixa, TipoDeProduto } from '@modulos/catalogo/publico/dominio';
import { criarPoliticasDeLoteV1 } from '@modulos/estoque/publico/dominio';
import { quantidade } from '@plataforma/dominio/quantidade';
import { criarRegistro } from '@plataforma/registros/registro';
import { diferencaDeEstoqueV2, estoqueAplicadoDaVendaV2, produtoDaLinhaV2 } from './estoqueDaVendaV2';
import type { ItemDaVendaV2 } from './vendaV2';

const item = (produtoId: string, quantidade: number, tipoProduto = 'simples'): ItemDaVendaV2 => ({
  produtoId,
  varianteId: produtoId,
  produtoVersao: 1,
  tipoProduto,
  nome: produtoId,
  varianteDescricao: '',
  categoriaId: null,
  categoriaNome: null,
  colecaoId: null,
  colecaoNome: null,
  unidade: 'un',
  quantidade,
  precoTabelaCentavos: 1000,
  precoUnitarioCentavos: 1000,
  origemPreco: 'TABELA',
  subtotalCentavos: 1000 * quantidade,
  descontoAlocadoCentavos: 0,
  totalCentavos: 1000 * quantidade,
});

describe('estoqueDaVendaV2', () => {
  it('produtoDaLinhaV2 assume simples controlando estoque sem componentes', () => {
    expect(produtoDaLinhaV2({ tipoProduto: 'simples' })).toEqual({
      tipo: 'simples',
      controlaEstoque: true,
      componentes: [],
    });
  });

  it('estoqueAplicadoDaVendaV2 planeja baixa por linha, respeitando produtos do cache e registro de tipos', () => {
    const produtos = new Map<string, ProdutoParaBaixa>([
      ['p2', { tipo: 'simples', controlaEstoque: false, componentes: [] }],
      [
        'k1',
        {
          tipo: 'kit',
          controlaEstoque: true,
          componentes: [
            { varianteId: 'c1', quantidade: quantidade(2) },
            { varianteId: 'c2', quantidade: quantidade(1) },
          ],
        },
      ],
    ]);
    const tipos = criarRegistro<TipoDeProduto>('catalogo.tipos');
    tipos.registrar('kit', {
      baixa: (p, _v, qtd) =>
        p.componentes.map((c) => ({ varianteId: c.varianteId, quantidade: quantidade(qtd * c.quantidade) })),
    });

    expect(estoqueAplicadoDaVendaV2([item('p1', 3), item('p2', 5)], 'd1', produtos)).toEqual([
      { varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 3 },
    ]);
    expect(estoqueAplicadoDaVendaV2([item('k1', 2, 'kit')], 'd1', produtos, tipos)).toEqual([
      { varianteId: 'c1', depositoId: 'd1', loteId: null, quantidade: 4 },
      { varianteId: 'c2', depositoId: 'd1', loteId: null, quantidade: 2 },
    ]);
    expect(estoqueAplicadoDaVendaV2([item('p1', 2)], 'd2')).toEqual([
      { varianteId: 'p1', depositoId: 'd2', loteId: null, quantidade: 2 },
    ]);
    const politicas = criarPoliticasDeLoteV1().registrar('pega-lote', {
      escolher: (q) => [{ loteId: 'L-1', quantidade: q }],
    });
    expect(
      estoqueAplicadoDaVendaV2([item('p1', 2)], 'd1', produtos, undefined, {
        controlaLote: () => true,
        politica: 'pega-lote',
        politicas,
      }),
    ).toEqual([{ varianteId: 'p1', depositoId: 'd1', loteId: 'L-1', quantidade: 2 }]);
  });

  it('diferencaDeEstoqueV2 calcula deltas para registro, edição (descartando zeros) e cancelamento', () => {
    const antes = [
      { varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 3 },
      { varianteId: 'p2', depositoId: 'd1', loteId: null, quantidade: 2 },
    ];
    const depois = [
      { varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 3 },
      { varianteId: 'p2', depositoId: 'd1', loteId: null, quantidade: 5 },
      { varianteId: 'p3', depositoId: 'd2', loteId: 'l1', quantidade: 1 },
    ];
    expect(diferencaDeEstoqueV2([], antes)).toEqual([
      { varianteId: 'p1', depositoId: 'd1', loteId: null, delta: -3 },
      { varianteId: 'p2', depositoId: 'd1', loteId: null, delta: -2 },
    ]);
    expect(diferencaDeEstoqueV2(antes, depois)).toEqual([
      { varianteId: 'p2', depositoId: 'd1', loteId: null, delta: -3 },
      { varianteId: 'p3', depositoId: 'd2', loteId: 'l1', delta: -1 },
    ]);
    expect(diferencaDeEstoqueV2(antes, [])).toEqual([
      { varianteId: 'p1', depositoId: 'd1', loteId: null, delta: 3 },
      { varianteId: 'p2', depositoId: 'd1', loteId: null, delta: 2 },
    ]);
  });
});
