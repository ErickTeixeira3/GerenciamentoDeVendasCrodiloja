import { describe, expect, it } from 'vitest';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import { adicionarAoCarrinho } from './carrinho';
import { aplicarDescontoDaRegra, CAMPO_INICIAL } from './campoDeDesconto';
import { calcularCheckoutV1 } from './checkoutV1';
import { ajusteGravadoV1, itemDaVendaV1, produtoDoCarrinhoDeLegado, vendaDoPdvV1 } from './vendaDoPdvV1';

const regra: RegraDePreco = {
  id: 'r1',
  origemId: 'o1',
  origemNome: null,
  ativo: true,
  comissao: { modo: 'percentual', bp: bp(1000) },
  descontoPadrao: { modo: 'valor', centavos: centavos(500) },
  precosPorProduto: { p1: centavos(4500) },
  precosPorColecao: {},
  precosPorCategoria: {},
};
const dados = {
  origem: { id: 'o1', nome: 'Feira' },
  deposito: { depositoId: 'd1', depositoNome: 'Principal' },
  regra,
  formaId: 'pix',
  observacoes: '',
  criadoPor: '',
};

describe('venda do PDV no formato v1 (F2-T10a)', () => {
  it('produto de hoje vira produto do carrinho; custo inválido vira 0', () => {
    expect(produtoDoCarrinhoDeLegado({ id: 'p1', nome: 'Camiseta', preco: 50, precoCusto: '20.5' })).toEqual({
      produtoId: 'p1',
      nome: 'Camiseta',
      precoTabelaCentavos: 5000,
      precoCustoCentavos: 2050,
      categoriaId: null,
      colecaoId: null,
    });
    expect(produtoDoCarrinhoDeLegado({ id: 'p2' })).toMatchObject({ nome: '', precoCustoCentavos: 0 });
  });

  it('ajuste do domínio vira { tipo, valor } gravado', () => {
    expect(ajusteGravadoV1({ modo: 'percentual', bp: bp(1250) })).toEqual({ tipo: 'pct', valor: 12.5 });
    expect(ajusteGravadoV1({ modo: 'valor', centavos: centavos(199) })).toEqual({ tipo: 'val', valor: 1.99 });
  });

  it('linha do carrinho vira o item gravado hoje, com o preço da regra e o de tabela', () => {
    const produto = produtoDoCarrinhoDeLegado({ id: 'p1', nome: 'Camiseta', preco: 50, precoCusto: 20 });
    const [item] = adicionarAoCarrinho(adicionarAoCarrinho([], produto, regra), produto, regra);
    expect(itemDaVendaV1(item!)).toEqual({
      produtoId: 'p1',
      nome: 'Camiseta',
      precoUnitario: 45,
      precoOriginal: 50,
      origemPreco: 'REGRA_ORIGEM_PRODUTO',
      regraPrecoId: 'r1',
      regraPrecoNome: null,
      precoCusto: 20,
      categoriaId: '',
      colecaoId: '',
      quantidade: 2,
      subtotal: 90,
    });
  });

  it('documento com desconto da regra, forma com desconto e taxa, comissão e depósito', () => {
    const produto = produtoDoCarrinhoDeLegado({ id: 'p1', nome: 'Camiseta', preco: 50, categoriaId: 'c1' });
    const itens = adicionarAoCarrinho([], produto, regra);
    const campo = aplicarDescontoDaRegra(CAMPO_INICIAL, regra.descontoPadrao!);
    const pagamentos = configDePagamentosDeLegado({
      pix: { desconto: { ativo: true, tipo: 'pct', valor: 10 }, taxa: { ativo: true, tipo: 'val', valor: 1 } },
    });
    const r = calcularCheckoutV1(itens, { origemId: 'o1', regra, promocoes: [], pagamentos, formaId: 'pix' }, campo);
    const venda = vendaDoPdvV1(itens, campo, r, dados);
    expect(venda).toMatchObject({
      origemId: 'o1',
      eventoNome: 'Feira',
      depositoId: 'd1',
      regraPrecoId: 'r1',
      subtotal: 45,
      desconto: 5,
      valorTotal: 40,
      comissao: 4,
      taxaPagamento: 1,
      taxaPagamentoConfig: { tipo: 'val', valor: 1 },
      valorLiquido: 39,
      observacoes: '',
      criadoPor: 'sistema',
      itens: [expect.objectContaining({ categoriaId: 'c1', subtotal: 45 })],
    });
    expect(venda.auditoriaDesconto).toEqual({
      valorTotalDesconto: 5,
      natureza: 'REGRA_ORIGEM',
      foiEditadoManualmente: true,
      valorCalculadoAutomatico: 4.5,
      inputInformado: { tipo: 'val', valor: 5 },
      promocoesAplicadas: [],
      descontoFormaPagamento: { forma: 'pix', tipo: 'pct', valorConfigurado: 10, descontoCalculado: 4.5 },
      descontoRegraOrigem: { regraId: 'r1', origemNome: 'Feira', tipo: 'val', valorConfigurado: 5 },
    });
  });

  it('sem regra, sem forma configurada e com quem registrou', () => {
    const produto = produtoDoCarrinhoDeLegado({ id: 'p1', nome: 'Camiseta', preco: 50 });
    const itens = adicionarAoCarrinho([], produto, null);
    const r = calcularCheckoutV1(
      itens,
      { origemId: 'o1', regra: null, promocoes: [], pagamentos: {}, formaId: 'pix' },
      CAMPO_INICIAL,
    );
    const venda = vendaDoPdvV1(itens, CAMPO_INICIAL, r, {
      ...dados,
      regra: null,
      observacoes: 'troca',
      criadoPor: 'caixa',
    });
    expect(venda).toMatchObject({
      regraPrecoId: null,
      comissao: 0,
      taxaPagamento: 0,
      taxaPagamentoConfig: null,
      observacoes: 'troca',
      criadoPor: 'caixa',
    });
    expect(venda.auditoriaDesconto).toMatchObject({
      natureza: 'NENHUM',
      descontoFormaPagamento: null,
      descontoRegraOrigem: null,
    });
  });
});
