import { describe, expect, it } from 'vitest';
import { bp, centavos, type Ajuste } from '@plataforma/dominio/dinheiro';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import type { ItemPrecificavel, RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import {
  adicionarAoCarrinho,
  alterarQuantidade,
  descartarVendaEnviada,
  quantidadeDeItens,
  reprecificarCarrinho,
  subtotalDoCarrinho,
  type ProdutoDoCarrinho,
} from './carrinho';
import {
  alternarTipoDoDesconto,
  aplicarDescontoDaRegra,
  CAMPO_INICIAL,
  digitarDesconto,
  podeAplicarDescontoDaRegra,
  podeRestaurarAutomatico,
  restaurarAutomatico,
  sincronizarComAutomatico,
  type CampoDeDesconto,
} from './campoDeDesconto';
import { calcularCheckoutV1, depositoDaVendaV1, naturezaDoDescontoV1, type ContextoDoCheckout } from './checkoutV1';

const c = centavos;
const pct = (n: number): Ajuste => ({ modo: 'percentual', bp: bp(n * 100) });
const reais = (n: number): Ajuste => ({ modo: 'valor', centavos: c(n * 100) });

const camiseta: ProdutoDoCarrinho = {
  produtoId: 'p1',
  nome: 'Camiseta',
  precoTabelaCentavos: c(5000),
  precoCustoCentavos: c(2000),
  categoriaId: 'cat',
  colecaoId: null,
};
const bone: ProdutoDoCarrinho = { ...camiseta, produtoId: 'p2', nome: 'Boné', precoTabelaCentavos: c(3000) };

const regra = (extra: Partial<RegraDePreco> = {}): RegraDePreco => ({
  id: 'r1',
  origemId: 'o1',
  origemNome: 'Feira',
  ativo: true,
  comissao: null,
  descontoPadrao: null,
  precosPorProduto: {},
  precosPorColecao: {},
  precosPorCategoria: {},
  ...extra,
});

const promo = (extra: Partial<Promocao> = {}): Promocao => ({
  id: 'pr1',
  nome: 'Leve 2',
  ativo: true,
  tipoAlvo: 'geral',
  alvoIds: [],
  quantidadeMinima: 2,
  modoAplicacao: 'atingiu',
  desconto: reais(10),
  origemIds: null,
  ...extra,
});

describe('carrinho (PDVVEN-04, PDVVEN-05, PDVVEN-10)', () => {
  it('adiciona, soma quantidade reaplicando o preço de agora e remove ao chegar a 0', () => {
    let itens = adicionarAoCarrinho([], camiseta, null);
    itens = adicionarAoCarrinho(itens, bone, null);
    const comRegra = regra({ precosPorProduto: { p1: c(4500) } });
    itens = adicionarAoCarrinho(itens, camiseta, comRegra);
    expect(itens.map((i) => [i.produtoId, i.quantidade, i.preco.precoUnitarioCentavos, i.preco.origemPreco])).toEqual([
      ['p1', 2, 4500, 'REGRA_PRODUTO'],
      ['p2', 1, 3000, 'TABELA'],
    ]);
    expect(subtotalDoCarrinho(itens)).toBe(12000);
    expect(quantidadeDeItens(itens)).toBe(3);

    itens = alterarQuantidade(itens, 'p1', 3);
    expect(itens[0]?.preco.precoUnitarioCentavos).toBe(4500);
    expect(alterarQuantidade(itens, 'p2', -1).map((i) => i.produtoId)).toEqual(['p1']);
  });

  it('[M10] depois da venda, sai só o que foi vendido: o que entrou durante a gravação fica', () => {
    const enviados = adicionarAoCarrinho(adicionarAoCarrinho([], camiseta, null), bone, null);
    expect(descartarVendaEnviada(enviados, enviados)).toEqual([]);
    const depois = adicionarAoCarrinho(
      adicionarAoCarrinho(enviados, camiseta, null),
      { ...bone, produtoId: 'p3' },
      null,
    );
    const sobra = descartarVendaEnviada(depois, enviados);
    expect(sobra.map((i) => [i.produtoId, i.quantidade])).toEqual([
      ['p1', 1],
      ['p3', 1],
    ]);
  });

  it('a troca de regra reprecifica pelo produto atual; produto que saiu da lista fica como está', () => {
    const itens = adicionarAoCarrinho(adicionarAoCarrinho([], camiseta, null), bone, null);
    const produtos = new Map<string, ItemPrecificavel>([['p1', camiseta]]);
    const novo = reprecificarCarrinho(itens, produtos, regra({ precosPorCategoria: { cat: c(1000) } }));
    expect(novo.map((i) => i.preco.precoUnitarioCentavos)).toEqual([1000, 3000]);
  });
});

describe('campo de desconto, como hoje (PDVVEN-13, PDVVEN-14; M6)', () => {
  const sincronizar = (campo: CampoDeDesconto, automatico: number, formaMudou = false, carrinhoVazio = false) =>
    sincronizarComAutomatico(campo, { automatico: c(automatico), formaMudou, carrinhoVazio });

  it('sem edição, acompanha o automático, em R$', () => {
    const campo = sincronizar(CAMPO_INICIAL, 500);
    expect(campo).toEqual({ entrada: reais(5), editado: false, automaticoAnterior: 500, modo: 'AUTO' });
    expect(sincronizar(campo, 300).entrada).toEqual(reais(3));
  });

  it('editado: o automático que desce não mexe; o que sobe apaga a edição (M6)', () => {
    const editado = digitarDesconto(sincronizar(CAMPO_INICIAL, 500), 2);
    const desceu = sincronizar(editado, 300);
    expect(desceu).toMatchObject({ entrada: reais(2), editado: true, automaticoAnterior: 300 });
    expect(sincronizar(desceu, 300, true)).toEqual(desceu);
    expect(sincronizar(desceu, 400)).toMatchObject({ entrada: reais(4), editado: false, modo: 'AUTO' });
  });

  it('troca de forma sem edição reaplica o automático; carrinho vazio zera e mantém o tipo', () => {
    const emPct = alternarTipoDoDesconto(CAMPO_INICIAL);
    const vazio = sincronizar(emPct, 0, false, true);
    expect(vazio).toEqual({
      entrada: { modo: 'percentual', bp: 0 },
      editado: false,
      automaticoAnterior: 0,
      modo: 'AUTO',
    });
    expect(sincronizar(vazio, 0)).toEqual(vazio);
    expect(sincronizar(vazio, 0, true).entrada).toEqual(reais(0));
    expect(sincronizar(CAMPO_INICIAL, 0, false, true).entrada).toEqual(reais(0));
  });

  it('digitar, alternar R$/%, restaurar e aplicar o desconto da regra', () => {
    expect(digitarDesconto(CAMPO_INICIAL, -3).entrada).toEqual(reais(0));
    expect(digitarDesconto(CAMPO_INICIAL, Number.NaN).entrada).toEqual(reais(0));
    expect(digitarDesconto(CAMPO_INICIAL, 12.345)).toMatchObject({
      entrada: { modo: 'valor', centavos: 1235 },
      modo: 'MANUAL',
    });
    const emPct = alternarTipoDoDesconto(digitarDesconto(CAMPO_INICIAL, 10));
    expect(emPct.entrada).toEqual(pct(10));
    expect(digitarDesconto(emPct, 12.5).entrada).toEqual(pct(12.5));
    expect(alternarTipoDoDesconto(emPct).entrada).toEqual(reais(10));

    expect(podeRestaurarAutomatico(emPct, c(100))).toBe(true);
    expect(podeRestaurarAutomatico(emPct, c(0))).toBe(false);
    expect(restaurarAutomatico(emPct, c(100))).toMatchObject({ entrada: reais(1), editado: false, modo: 'AUTO' });

    expect(podeAplicarDescontoDaRegra(CAMPO_INICIAL, pct(5))).toBe(true);
    expect(podeAplicarDescontoDaRegra(CAMPO_INICIAL, null)).toBe(false);
    expect(podeAplicarDescontoDaRegra(emPct, pct(5))).toBe(false);
    expect(aplicarDescontoDaRegra(CAMPO_INICIAL, pct(5))).toMatchObject({
      entrada: pct(5),
      editado: true,
      modo: 'REGRA_ORIGEM',
    });
  });
});

describe('checkout@1', () => {
  const pagamentos = configDePagamentosDeLegado({
    pix: { desconto: { ativo: true, tipo: 'pct', valor: 10 }, taxa: { ativo: true, tipo: 'pct', valor: 1 } },
    dinheiro: { taxa: { ativo: true, tipo: 'val', valor: 200 } },
  });
  const ctx = (extra: Partial<ContextoDoCheckout> = {}): ContextoDoCheckout => ({
    origemId: 'o1',
    regra: null,
    promocoes: [promo()],
    pagamentos,
    formaId: 'pix',
    ...extra,
  });
  const itens = adicionarAoCarrinho(adicionarAoCarrinho([], camiseta, null), bone, null);

  it('promoção, forma sobre o que sobrou, automático no campo, taxa e líquido (PDVVEN-11, 12, 20)', () => {
    const campo = sincronizarComAutomatico(CAMPO_INICIAL, {
      carrinhoVazio: false,
      automatico: c(1700),
      formaMudou: false,
    });
    const r = calcularCheckoutV1(itens, ctx(), campo);
    expect(r).toMatchObject({
      subtotalCentavos: 8000,
      promocoesCentavos: 1000,
      formaCentavos: 700,
      automaticoCentavos: 1700,
      descontoCentavos: 1700,
      totalCentavos: 6300,
      taxaCentavos: 63,
      liquidoCentavos: 6237,
      comissaoCentavos: 0,
      natureza: 'COMBINADO',
      editadoManualmente: false,
      ajusteDaForma: pct(10),
      taxaDaForma: pct(1),
      descontoDaRegra: null,
    });
    expect(r.promocoesAplicadas.map((p) => p.id)).toEqual(['pr1']);
  });

  it('campo editado substitui o automático; % e R$ limitados ao subtotal; comissão e taxa fixas', () => {
    const contexto = ctx({ formaId: 'dinheiro', regra: regra({ comissao: reais(15) }) });
    const emPct = alternarTipoDoDesconto(digitarDesconto(CAMPO_INICIAL, 150));
    expect(calcularCheckoutV1(itens, contexto, emPct)).toMatchObject({
      descontoCentavos: 8000,
      totalCentavos: 0,
      comissaoCentavos: 1500,
      taxaCentavos: 20000,
      liquidoCentavos: -20000,
      natureza: 'MANUAL',
      editadoManualmente: true,
      ajusteDaForma: null,
    });
    const r = calcularCheckoutV1(
      itens,
      ctx({ regra: regra({ comissao: pct(10) }) }),
      digitarDesconto(CAMPO_INICIAL, 30),
    );
    expect(r).toMatchObject({ descontoCentavos: 3000, totalCentavos: 5000, comissaoCentavos: 500 });
  });

  it('desconto padrão da regra vai para a auditoria e a natureza REGRA_ORIGEM', () => {
    const comDesconto = regra({ descontoPadrao: pct(5) });
    const r = calcularCheckoutV1(itens, ctx({ regra: comDesconto }), aplicarDescontoDaRegra(CAMPO_INICIAL, pct(5)));
    expect(r).toMatchObject({
      descontoCentavos: 400,
      natureza: 'REGRA_ORIGEM',
      descontoDaRegra: { regraId: 'r1', ajuste: pct(5) },
    });
    const semDesconto = calcularCheckoutV1(
      itens,
      ctx({ formaId: 'credito' }),
      aplicarDescontoDaRegra(CAMPO_INICIAL, pct(5)),
    );
    expect(semDesconto).toMatchObject({ descontoDaRegra: null, taxaCentavos: 0, taxaDaForma: null });
  });

  it('natureza, na precedência de hoje', () => {
    const auto = (promocoesCentavos: number, formaCentavos: number) => ({
      promocoesCentavos: c(promocoesCentavos),
      formaCentavos: c(formaCentavos),
    });
    expect(naturezaDoDescontoV1(c(0), digitarDesconto(CAMPO_INICIAL, 1), auto(1, 1))).toBe('NENHUM');
    expect(naturezaDoDescontoV1(c(1), { ...CAMPO_INICIAL, modo: 'MANUAL' }, auto(1, 1))).toBe('MANUAL');
    expect(naturezaDoDescontoV1(c(1), CAMPO_INICIAL, auto(1, 0))).toBe('PROMOCAO_AUTOMATICA');
    expect(naturezaDoDescontoV1(c(1), CAMPO_INICIAL, auto(0, 1))).toBe('FORMA_PAGAMENTO');
    expect(naturezaDoDescontoV1(c(1), CAMPO_INICIAL, auto(0, 0))).toBe('MANUAL');
  });

  it('depósito da venda: o da origem, senão o padrão, senão nenhum', () => {
    const depositos = [
      { id: 'd1', nome: 'Loja' },
      { id: 'd2', nome: 'Feira' },
    ];
    const padrao = depositos[0] ?? null;
    expect(depositoDaVendaV1('d2', depositos, padrao)).toEqual({ depositoId: 'd2', depositoNome: 'Feira' });
    expect(depositoDaVendaV1('sumiu', depositos, padrao)).toEqual({ depositoId: 'sumiu', depositoNome: 'Loja' });
    expect(depositoDaVendaV1(null, depositos, padrao)).toEqual({ depositoId: 'd1', depositoNome: 'Loja' });
    expect(depositoDaVendaV1(null, [], null)).toEqual({ depositoId: null, depositoNome: null });
  });
});
