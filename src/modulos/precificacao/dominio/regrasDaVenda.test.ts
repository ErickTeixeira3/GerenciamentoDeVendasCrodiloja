// As regras e os produtos como a venda os usa (F13-T05; D-97, B): das entidades da sessão, sem o formato de tela v1. Os
// cenários são os dos conversores v1 das regras que o PDV usava: só as não excluídas, o nome da origem de
// hoje e os ajustes de valor zero ignorados (`ajustePositivo`); os preços, como estão (zero vale).
import { describe, expect, it } from 'vitest';

import { origemDeTeste, pct, produtoDeTeste, reais, regraDeTeste } from '../../../../tests/suporte/entidades';
import { centavos } from '@plataforma/dominio/dinheiro';
import { itemPrecificavelDoProduto, resolverPrecoUnitario } from './cadeiaDePreco';
import { regrasDaVenda, resolverRegraAtiva } from './regra';
import { REGISTROS } from '../../../../tests/suporte/registros';

const ORIGENS = [
  origemDeTeste('o1', 'Feira'),
  origemDeTeste('o2', '', null),
  origemDeTeste('o3', 'Antiga', null, true),
];

describe('regrasDaVenda', () => {
  it('só as não excluídas, na ordem lida, com o nome da origem de hoje (vazio ou sem origem: null)', () => {
    const regras = regrasDaVenda(
      [
        regraDeTeste('o3', { nome: 'Regra - Antiga' }),
        regraDeTeste('o1', { nome: 'Regra - Feira', ativo: false }),
        regraDeTeste('o2'),
        regraDeTeste('o4'),
        regraDeTeste('o5', { excluido: true }),
      ],
      ORIGENS,
    );
    expect(regras.map((r) => [r.id, r.origemNome, r.ativo])).toEqual([
      ['o3', 'Antiga', true],
      ['o1', 'Feira', false],
      ['o2', null, true],
      ['o4', null, true],
    ]);
  });

  it('a comissão e o desconto padrão de valor zero viram null; os preços ficam como estão, zero inclusive', () => {
    const [regra] = regrasDaVenda(
      [
        regraDeTeste('o1', {
          comissao: pct(0),
          descontoPadrao: reais(0),
          precosPorProduto: { p1: 0, p2: 990 },
          precosPorColecao: { co1: 1200 },
          precosPorCategoria: { c1: 1500 },
        }),
      ],
      ORIGENS,
    );
    expect(regra).toEqual({
      id: 'o1',
      origemId: 'o1',
      origemNome: 'Feira',
      ativo: true,
      comissao: null,
      descontoPadrao: null,
      precosPorProduto: { p1: centavos(0), p2: centavos(990) },
      precosPorColecao: { co1: centavos(1200) },
      precosPorCategoria: { c1: centavos(1500) },
    });
    const [comValor] = regrasDaVenda([regraDeTeste('o1', { comissao: pct(10), descontoPadrao: reais(2) })], []);
    expect(comValor).toMatchObject({ comissao: pct(10), descontoPadrao: reais(2), origemNome: null });
  });

  it('a regra ativa da origem resolve o preço do produto do catálogo, em centavos', () => {
    const regras = regrasDaVenda([regraDeTeste('o1', { precosPorProduto: { p1: 750 } })], ORIGENS);
    const regra = resolverRegraAtiva(regras, 'o1');
    const produto = produtoDeTeste({ id: 'p1', precoCentavos: 1000, categoriaId: 'c1' });
    expect(resolverPrecoUnitario(itemPrecificavelDoProduto(produto), regra, REGISTROS.elosDePreco)).toMatchObject({
      precoUnitarioCentavos: 750,
      precoTabelaCentavos: 1000,
      origemPreco: 'REGRA_PRODUTO',
      regraId: 'o1',
      regraNome: 'Feira',
    });
  });
});

describe('itemPrecificavelDoProduto', () => {
  it('o preço de tabela em centavos; sem categoria ou coleção (null ou vazio), null', () => {
    expect(itemPrecificavelDoProduto(produtoDeTeste({ id: 'p1', precoCentavos: 1250, colecaoId: 'co1' }))).toEqual({
      produtoId: 'p1',
      precoTabelaCentavos: centavos(1250),
      categoriaId: null,
      colecaoId: 'co1',
    });
    expect(itemPrecificavelDoProduto({ id: 'p2', precoCentavos: centavos(0), categoriaId: '', colecaoId: '' })).toEqual(
      { produtoId: 'p2', precoTabelaCentavos: centavos(0), categoriaId: null, colecaoId: null },
    );
  });
});
