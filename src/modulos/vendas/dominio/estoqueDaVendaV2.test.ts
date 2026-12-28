// Cobertura do domínio de estoque da venda v2 (F6-T02.e; DoD-15).
import { describe, expect, it } from 'vitest';

import type { ProdutoParaBaixa, TipoDeProduto } from '@modulos/catalogo/publico/dominio';
import { criarPoliticasDeLoteV1 } from '@modulos/estoque/publico/dominio';
import { quantidade } from '@plataforma/dominio/quantidade';
import { criarRegistro } from '@plataforma/registros/registro';
import { diferencaDeEstoqueV2, estoqueAplicadoDaVendaV2, previaDaEdicaoV2, produtoDaLinhaV2 } from './estoqueDaVendaV2';
import type { ItemDaVendaV2 } from './vendaV2';
import { REGISTROS } from '../../../../tests/suporte/registros';

/** Os registros da baixa montados como no app (F14-T02.b). */
const BAIXA = { tipos: REGISTROS.tiposDeProduto, politicas: REGISTROS.politicasDeLote };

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

    expect(estoqueAplicadoDaVendaV2([item('p1', 3), item('p2', 5)], 'd1', produtos, BAIXA)).toEqual([
      { varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 3 },
    ]);
    expect(estoqueAplicadoDaVendaV2([item('k1', 2, 'kit')], 'd1', produtos, { ...BAIXA, tipos })).toEqual([
      { varianteId: 'c1', depositoId: 'd1', loteId: null, quantidade: 4 },
      { varianteId: 'c2', depositoId: 'd1', loteId: null, quantidade: 2 },
    ]);
    expect(estoqueAplicadoDaVendaV2([item('p1', 2)], 'd2', new Map(), BAIXA)).toEqual([
      { varianteId: 'p1', depositoId: 'd2', loteId: null, quantidade: 2 },
    ]);
    const politicas = criarPoliticasDeLoteV1().registrar('pega-lote', {
      escolher: (q) => [{ loteId: 'L-1', quantidade: q }],
    });
    expect(
      estoqueAplicadoDaVendaV2(
        [item('p1', 2)],
        'd1',
        produtos,
        { ...BAIXA, politicas },
        { controlaLote: () => true, politica: 'pega-lote' },
      ),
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
  it('previaDaEdicaoV2 soma por (variante, depósito) e fecha com a diferença da gravação (F11-T04, VENEDI-09)', () => {
    const gravado = [
      { varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 3 },
      { varianteId: 'p2', depositoId: 'd1', loteId: 'l1', quantidade: 1 },
      { varianteId: 'p2', depositoId: 'd1', loteId: 'l2', quantidade: 1 },
    ];
    // Mesmo depósito: p1 de 3 para 1, p2 sem mudança (os lotes somam 2), p3 novo.
    const mesmo = estoqueAplicadoDaVendaV2([item('p1', 1), item('p2', 2), item('p3', 4)], 'd1', new Map(), BAIXA);
    expect(previaDaEdicaoV2(gravado, mesmo)).toEqual([
      { varianteId: 'p1', depositoId: 'd1', quantidadeOriginal: 3, quantidadeNova: 1, delta: 2 },
      { varianteId: 'p3', depositoId: 'd1', quantidadeOriginal: 0, quantidadeNova: 4, delta: -4 },
    ]);
    // Outro depósito (a origem trocou): tudo volta ao d1 e sai do d2, como a gravação faz.
    const outro = estoqueAplicadoDaVendaV2([item('p1', 3)], 'd2', new Map(), BAIXA);
    const previa = previaDaEdicaoV2(gravado, outro);
    expect(previa).toEqual([
      { varianteId: 'p1', depositoId: 'd1', quantidadeOriginal: 3, quantidadeNova: 0, delta: 3 },
      { varianteId: 'p2', depositoId: 'd1', quantidadeOriginal: 2, quantidadeNova: 0, delta: 2 },
      { varianteId: 'p1', depositoId: 'd2', quantidadeOriginal: 0, quantidadeNova: 3, delta: -3 },
    ]);
    const soma = (ls: readonly { readonly delta: number }[]) => ls.reduce((t, l) => t + l.delta, 0);
    expect(soma(previa)).toBe(soma(diferencaDeEstoqueV2(gravado, outro)));
    expect(previaDaEdicaoV2(gravado, gravado)).toEqual([]);
  });
});
