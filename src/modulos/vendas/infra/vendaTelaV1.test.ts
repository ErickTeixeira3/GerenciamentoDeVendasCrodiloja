// Conversões tela v1 ↔ venda v2 (F6-T02.e).
import { describe, expect, it } from 'vitest';

import {
  ajustesDaTelaV1,
  alocarPeloMaiorResto,
  chaveDoAjuste,
  conteudoDaTelaV1,
  idDaTela,
  primeiroTexto,
  TIPO_LEGADO,
} from './vendaDaTelaV1';
import {
  ajusteGravadoParaTelaV1,
  auditoriaDoDescontoV1,
  custoDoItemV2,
  instanteGravado,
  vendaParaTelaV1,
} from './vendaParaTelaV1';

describe('vendaDaTelaV1 e vendaParaTelaV1', () => {
  it('alocarPeloMaiorResto distribui centavos sem exceder nenhuma parte', () => {
    expect(alocarPeloMaiorResto(10, [33, 33, 34])).toEqual([3, 3, 4]);
    expect(alocarPeloMaiorResto(0, [100, 200])).toEqual([0, 0]);
    expect(alocarPeloMaiorResto(500, [100, 200])).toEqual([100, 200]);
  });

  it('helpers básicos e ajustesDaTelaV1 cobrem auditoria ausente, manual, regra, combo e soma divergente', () => {
    expect(primeiroTexto('', '  ', ' a ', 'b')).toBe('a');
    expect(primeiroTexto(null, '')).toBe('');
    expect(idDaTela(' c1 ')).toBe('c1');
    expect(idDaTela('')).toBeNull();
    expect(chaveDoAjuste('PROMOCAO', 'p1')).toBe('promocao:p1');
    expect(chaveDoAjuste('MANUAL', null)).toBe('manual');

    expect(ajustesDaTelaV1({}, 1000, 200, 'pix', 'o1')).toHaveLength(1);
    expect(ajustesDaTelaV1({}, 1000, 200, 'pix', 'o1')[0]?.tipo).toBe(TIPO_LEGADO);
    expect(ajustesDaTelaV1({}, 1000, 200, 'pix', 'o1', { semConfiguracao: 'MANUAL' })[0]?.tipo).toBe('MANUAL');
    expect(ajustesDaTelaV1({}, 1000, 0, 'pix', 'o1')).toEqual([]);

    const manual = ajustesDaTelaV1(
      { auditoriaDesconto: { natureza: 'MANUAL', inputInformado: { tipo: 'pct', valor: 10 } } },
      1000,
      100,
      'pix',
      'o1',
    );
    expect(manual[0]).toMatchObject({ tipo: 'MANUAL', config: { modo: 'percentual', bp: 1000 }, valorCentavos: 100 });

    const regra = ajustesDaTelaV1(
      { auditoriaDesconto: { natureza: 'REGRA_ORIGEM', descontoRegraOrigem: { tipo: 'val', valorConfigurado: 5 } } },
      1000,
      500,
      'pix',
      'o1',
    );
    expect(regra[0]).toMatchObject({ tipo: 'DESCONTO_REGRA', refId: 'o1', config: { modo: 'valor', centavos: 500 } });

    const combo = ajustesDaTelaV1(
      {
        auditoriaDesconto: {
          natureza: 'COMBINADO',
          promocoesAplicadas: [{ id: 'pr1', nome: 'Combo', desconto: 2 }],
          descontoFormaPagamento: { tipo: 'pct', valorConfigurado: 10, descontoCalculado: 0.8 },
        },
      },
      1000,
      280,
      'pix',
      'o1',
    );
    expect(combo.map((a) => [a.tipo, a.valorCentavos])).toEqual([
      ['PROMOCAO', 200],
      ['FORMA_PAGAMENTO', 80],
    ]);

    const contagens = { semAuditoria: 0, ajusteReconstruidoComoLegado: 0 };
    const divergente = ajustesDaTelaV1(
      { auditoriaDesconto: { natureza: 'COMBINADO', promocoesAplicadas: [{ id: 'pr1', desconto: 1 }] } },
      1000,
      300,
      'pix',
      'o1',
      { contagens },
    );
    expect(divergente[0]?.tipo).toBe(TIPO_LEGADO);
    expect(contagens.ajusteReconstruidoComoLegado).toBe(1);
  });

  it('ida e volta tela → v2 → tela preserva valores, custos históricos e cancelamento', () => {
    const conteudo = conteudoDaTelaV1(
      {
        formaPagamento: 'debito',
        desconto: 5,
        valorTotal: 35,
        taxaPagamento: 1,
        comissao: 3.5,
        observacoes: 'Obs',
        itens: [
          {
            produtoId: 'p1',
            nome: 'Camiseta',
            quantidade: 2,
            precoUnitario: 20,
            precoOriginal: 25,
            origemPreco: 'REGRA_ORIGEM_CATEGORIA',
            categoriaId: 'c1',
            colecaoId: '',
          },
        ],
      },
      {
        origemId: 'o1',
        depositoId: 'd1',
        cancelada: false,
        semConfiguracao: 'MANUAL',
        referencias: {
          categorias: new Map([['c1', 'Roupas']]),
          colecoes: new Map(),
          produto: () => ({ versao: 3, tipo: 'simples', unidade: 'un' }),
        },
      },
    );
    expect(conteudo.subtotalCentavos).toBe(4000);
    expect(conteudo.totalCentavos).toBe(3500);
    expect(conteudo.liquidoCentavos).toBe(3400);
    expect(conteudo.itens[0]).toMatchObject({
      produtoVersao: 3,
      categoriaNome: 'Roupas',
      colecaoId: null,
      origemPreco: 'REGRA_CATEGORIA',
      descontoAlocadoCentavos: 500,
    });

    const t1 = new Date('2026-12-01T10:00:00Z');
    const t2 = new Date('2026-12-10T10:00:00Z');
    const custoProduto = {
      porVariante: {
        p1: {
          custoCentavos: 1200,
          historico: [
            { desde: t1, custoCentavos: 900 },
            { desde: t2, custoCentavos: 1200 },
          ],
        },
      },
    };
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

    expect(ajusteGravadoParaTelaV1({ modo: 'percentual', bp: 500 }, 100)).toEqual({ tipo: 'pct', valor: 5 });
    expect(ajusteGravadoParaTelaV1(null, 250)).toEqual({ tipo: 'val', valor: 2.5 });
    expect(instanteGravado({ toDate: () => t1 })).toEqual(t1);
    expect(instanteGravado({ seconds: 1000 })).toEqual(new Date(1_000_000));
    expect(instanteGravado('x')).toBeNull();

    const tela = vendaParaTelaV1(
      'v1',
      {
        ...conteudo,
        origemId: 'o1',
        origemNome: 'Feira',
        depositoId: 'd1',
        depositoNome: 'Loja',
        contextoPreco: { regra: { id: 'o1', versao: 1 }, promocoes: [], pagamentos: null },
        vendedorNome: 'Maria',
        vendedorUid: 'u1',
        registradaEm: t2,
        atualizadoEm: t2,
        appVersao: '1.0.0',
        codigo: 'V1',
        versao: 2,
        status: 'cancelada',
        cancelamento: { em: t2, porUid: 'u1', motivo: 'Erro' },
      },
      () => 900,
    );
    expect(tela['cancelada']).toBe(true);
    expect(tela['excluido']).toBe(true);
    expect(tela['motivoCancelamento']).toBe('Erro');
    expect(tela['regraPrecoId']).toBe('o1');
    expect(
      auditoriaDoDescontoV1({ ajustes: conteudo.ajustes, descontoCentavos: 500, origemNome: 'Feira' }),
    ).toMatchObject({
      valorTotalDesconto: 5,
      natureza: 'MANUAL',
    });
  });
});
