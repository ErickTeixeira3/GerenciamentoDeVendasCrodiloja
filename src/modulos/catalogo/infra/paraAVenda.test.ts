// O que a venda lê do catálogo (F14-T07.a; D-104, AF-53): o produto da linha, os custos por variante com o histórico,
// os nomes das classificações e os custos só para quem vê custo (D-29), do cache e, com ele vazio, do servidor.
import { describe, expect, it } from 'vitest';

import { criarContextoV2EmMemoria, DA_EMPRESA } from '../../../../tests/suporte/contextoV2';
import {
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_PRODUTOS,
  CUSTOS_DOS_PRODUTOS,
} from '../colecoes';
import { criarCatalogoParaAVenda, custosDoProdutoDeV2, produtoDaVendaDeV2 } from './paraAVenda';

const T1 = new Date('2026-12-01T00:00:00Z');

describe('o catálogo para a venda (D-104)', () => {
  it('o produto da linha: versão, tipo, unidade da 1ª variante e a baixa; os padrões no documento sem os campos', () => {
    expect(
      produtoDaVendaDeV2({
        versao: 2,
        tipo: 'kit',
        controlaEstoque: false,
        variantes: [{ id: 'v1', unidade: 'kg' }],
        componentes: [{ varianteId: 'v9', quantidade: 2 }],
      }),
    ).toEqual({
      versao: 2,
      tipo: 'kit',
      unidade: 'kg',
      controlaEstoque: false,
      componentes: [{ varianteId: 'v9', quantidade: 2 }],
    });
    expect(produtoDaVendaDeV2({})).toEqual({
      versao: null,
      tipo: 'simples',
      unidade: 'un',
      controlaEstoque: true,
      componentes: [],
    });
  });

  it('os custos por variante: o de hoje e o histórico, só com as entradas que têm data', () => {
    const custos = custosDoProdutoDeV2({
      porVariante: {
        v1: {
          custoCentavos: 1200,
          historico: [{ desde: T1, custoCentavos: 900 }, { custoCentavos: 5 }, { desde: { seconds: 0 } }],
        },
        v2: { historico: 'quebrado' },
      },
    });
    expect(custos.get('v1')).toEqual({ custoCentavos: 1200, historico: [{ desde: T1, custoCentavos: 900 }] });
    expect(custos.get('v2')).toEqual({ custoCentavos: 0, historico: [] });
    expect(custosDoProdutoDeV2(null).size).toBe(0);
  });

  it('lê do cache os nomes e os produtos; os custos só para quem vê custo, do servidor quando o cache está vazio', async () => {
    const { banco, ctx } = criarContextoV2EmMemoria([
      COLECAO_DE_CATEGORIAS,
      COLECAO_DE_COLECOES,
      COLECAO_DE_PRODUTOS,
      COLECAO_DE_CUSTOS,
    ]);
    banco.semear(`${DA_EMPRESA}/Categorias/c1`, { nome: '  Camisetas ' });
    banco.semear(`${DA_EMPRESA}/Categorias/c2`, { nome: 7 });
    banco.semear(`${DA_EMPRESA}/Colecoes/col1`, { nome: 'Verão' });
    banco.semear(`${DA_EMPRESA}/Produtos/p1`, { versao: 1, tipo: 'simples', variantes: [{ id: 'p1', unidade: 'un' }] });
    banco.semear(`${DA_EMPRESA}/ProdutosCustos/p1`, { porVariante: { p1: { custoCentavos: 400, historico: [] } } });

    const catalogo = criarCatalogoParaAVenda(ctx.leitor, true);
    expect([...(await catalogo.nomesDasCategorias())]).toEqual([
      ['c1', 'Camisetas'],
      ['c2', ''],
    ]);
    expect([...(await catalogo.nomesDasColecoes())]).toEqual([['col1', 'Verão']]);
    expect([...(await catalogo.produtosDasLinhas(['p1', 'p2'])).keys()]).toEqual(['p1']);
    expect((await catalogo.custosDosProdutos()).get('p1')?.get('p1')?.custoCentavos).toBe(400);
    expect((await criarCatalogoParaAVenda(ctx.leitor, false).custosDosProdutos()).size).toBe(0);

    // O cache sem custos (o aparelho ainda não os ouviu): o histórico os pede ao servidor.
    const semCache = { ...ctx.leitor, lerColecaoDoCache: () => Promise.resolve([]) };
    const doServidor = await criarCatalogoParaAVenda(semCache, true).custosDosProdutos();
    expect(doServidor.get('p1')?.get('p1')?.custoCentavos).toBe(400);
    expect(CUSTOS_DOS_PRODUTOS).toBe('empresa/ProdutosCustos');
  });
});
