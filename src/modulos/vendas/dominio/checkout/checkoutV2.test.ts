import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { configDeTeste, pct, reais } from '../../../../../tests/suporte/entidades';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import type { ItemDoCarrinho } from './carrinho';
import { calcularCheckoutV2 } from './checkoutV2';
import { aplicarDescontoNosItens, chaveDoAjusteV2, criarEtapasDoCheckoutV2, estadoInicialDaCascata } from './etapas';
import { REGISTROS_DO_CHECKOUT } from '../../../../../tests/suporte/registros';

const item = (extra: Partial<ItemDoCarrinho> = {}): ItemDoCarrinho => ({
  produtoId: 'p1',
  nome: 'Adesivo',
  quantidade: 2,
  preco: {
    precoUnitarioCentavos: centavos(5000),
    precoTabelaCentavos: centavos(5000),
    origemPreco: 'TABELA',
    regraId: null,
    regraNome: null,
  },
  precoCustoCentavos: centavos(1000),
  categoriaId: 'cat-a',
  colecaoId: 'col-a',
  ...extra,
});

const promo = (extra: Partial<Promocao> = {}): Promocao => ({
  id: 'pr1',
  nome: 'Combo 60%',
  ativo: true,
  tipoAlvo: 'geral',
  alvoIds: [],
  quantidadeMinima: 1,
  modoAplicacao: 'atingiu',
  desconto: { modo: 'percentual', bp: bp(6000) },
  origemIds: null,
  ...extra,
});

const regraBase = (extra: Partial<RegraDePreco> = {}): RegraDePreco => ({
  id: 'orig-1',
  origemId: 'orig-1',
  origemNome: 'Feira',
  ativo: true,
  comissao: { modo: 'percentual', bp: bp(1000) },
  descontoPadrao: { modo: 'percentual', bp: bp(1000) },
  precosPorProduto: {},
  precosPorColecao: {},
  precosPorCategoria: {},
  ...extra,
});

const pagamentosBase = configDeTeste({
  pix: { desconto: { ativo: true, ajuste: pct(10) } },
  debito: { taxa: { ativo: true, ajuste: pct(2) } },
  credito: { taxa: { ativo: true, ajuste: reais(3) }, desconto: { ativo: true, ajuste: reais(5) } },
});

describe('checkout@2 (D-09 a D-12, D-31, M6 e M17)', () => {
  it('M17 corrigido: duas promoções de 60% em cascata resultam em 84%, nunca passam de 100%', () => {
    const r = calcularCheckoutV2(
      [item({ quantidade: 1, preco: { ...item().preco, precoUnitarioCentavos: centavos(10_000) } })],
      {
        ...REGISTROS_DO_CHECKOUT,
        contexto: {
          origemId: 'orig-1',
          regra: null,
          promocoes: [promo({ id: 'p2', ordem: 2, nome: 'Segunda' }), promo({ id: 'p1', ordem: 1, nome: 'Primeira' })],
          pagamentos: configDeTeste(),
          formaId: 'dinheiro',
        },
        descontoManual: null,
        descontosDesligados: [],
      },
    );
    expect(r.ajustes.map((a) => [a.refId, a.baseCentavos, a.valorCentavos])).toEqual([
      ['p1', 10_000, 6_000],
      ['p2', 4_000, 2_400],
    ]);
    expect(r.descontoCentavos).toBe(8_400);
    expect(r.totalCentavos).toBe(1_600);
  });

  it('uma promoção de um tipo que esta versão não conhece não é aplicada nem derruba o cálculo (AF-76)', () => {
    const r = calcularCheckoutV2([item()], {
      ...REGISTROS_DO_CHECKOUT,
      contexto: {
        origemId: 'orig-1',
        regra: null,
        promocoes: [promo({ id: 'nova', modoAplicacao: 'leve3pague2' }), promo({ id: 'p1' })],
        pagamentos: configDeTeste(),
        formaId: 'dinheiro',
      },
      descontoManual: null,
      descontosDesligados: [],
    });
    expect(r.ajustes.map((a) => a.refId)).toEqual(['p1']);
  });

  it('ordem D-31 completa: promoções → regra (automático, D-10) → forma → manual somando (D-09, M6)', () => {
    // Subtotal R$ 100,00 (10.000 c)
    // 1. Promoção 10% sobre cat-a (R$ 100 -> -10,00 -> sobra 90,00)
    // 2. Desconto regra 10% (-9,00 -> sobra 81,00)
    // 3. Forma pix 10% (-8,10 -> sobra 72,90)
    // 4. Desconto manual R$ 2,90 (-2,90 -> total 70,00)
    const r = calcularCheckoutV2([item({ quantidade: 2 })], {
      ...REGISTROS_DO_CHECKOUT,
      contexto: {
        origemId: 'orig-1',
        regra: regraBase(),
        promocoes: [
          promo({
            id: 'p1',
            nome: 'Adesivos 10%',
            tipoAlvo: 'categoria',
            alvoIds: ['cat-a'],
            desconto: { modo: 'percentual', bp: bp(1000) },
          }),
        ],
        pagamentos: pagamentosBase,
        formaId: 'pix',
      },
      descontoManual: { modo: 'valor', centavos: centavos(290) },
      descontosDesligados: [],
    });
    expect(r.versaoMotor).toBe('checkout@2');
    expect(r.ajustes.map((a) => [a.tipo, a.valorCentavos, a.automatico])).toEqual([
      ['PROMOCAO', 1000, true],
      ['DESCONTO_REGRA', 900, true],
      ['FORMA_PAGAMENTO', 810, true],
      ['MANUAL', 290, false],
    ]);
    expect(r.descontoCentavos).toBe(3000);
    expect(r.totalCentavos).toBe(7000);
    expect(r.comissaoCentavos).toBe(700);
    expect(r.taxaCentavos).toBe(0);
    expect(r.liquidoCentavos).toBe(7000);
  });

  it('aloca desconto proporcional ao saldo restante dos itens elegíveis', () => {
    const itA = item({
      produtoId: 'a',
      categoriaId: 'cat-a',
      quantidade: 1,
      preco: { ...item().preco, precoUnitarioCentavos: centavos(6000) },
    });
    const itB = item({
      produtoId: 'b',
      categoriaId: 'cat-b',
      quantidade: 1,
      preco: { ...item().preco, precoUnitarioCentavos: centavos(4000) },
    });
    const r = calcularCheckoutV2([itA, itB], {
      ...REGISTROS_DO_CHECKOUT,
      contexto: {
        origemId: 'orig-1',
        regra: null,
        promocoes: [
          promo({
            id: 'p1',
            tipoAlvo: 'categoria',
            alvoIds: ['cat-a'],
            desconto: { modo: 'valor', centavos: centavos(1000) },
          }),
        ],
        pagamentos: pagamentosBase,
        formaId: 'pix', // 10% sobre restante: A=5000, B=4000 (total 9000 -> 900: A=500, B=400)
      },
      descontoManual: { modo: 'percentual', bp: bp(1000) }, // 10% sobre restante: A=4500, B=3600 (total 8100 -> 810: A=450, B=360)
      descontosDesligados: [],
    });
    expect(r.itens.map((i) => [i.descontoAlocadoCentavos, i.totalCentavos])).toEqual([
      [1950, 4050],
      [760, 3240],
    ]);
    expect(r.totalCentavos).toBe(7290);
  });

  it('D-12: desligar ajustes individuais os mantém com valor 0 e desligado: true', () => {
    const r = calcularCheckoutV2([item({ quantidade: 2 })], {
      ...REGISTROS_DO_CHECKOUT,
      contexto: {
        origemId: 'orig-1',
        regra: regraBase(),
        promocoes: [promo({ id: 'p1', desconto: { modo: 'percentual', bp: bp(1000) } })],
        pagamentos: pagamentosBase,
        formaId: 'pix',
      },
      descontoManual: { modo: 'valor', centavos: centavos(500) },
      descontosDesligados: ['promocao:p1', 'regra:orig-1', 'forma:pix'],
    });
    expect(r.ajustes.filter((a) => a.automatico).map((a) => [a.chave, a.valorCentavos, a.desligado])).toEqual([
      ['promocao:p1', 0, true],
      ['regra:orig-1', 0, true],
      ['forma:pix', 0, true],
    ]);
    expect(r.descontoCentavos).toBe(500);
    expect(r.totalCentavos).toBe(9500);
  });

  it('cobre casos de borda: forma desconhecida, ajuste zerado, regra sem desconto, taxa e etapa empatada na ordem', () => {
    const etapas = criarEtapasDoCheckoutV2()
      .registrar('extra@1', { id: 'extra@1', ordem: 200, executar: (e) => e })
      .registrar('extra@0', { id: 'extra@0', ordem: 200, executar: (e) => e })
      .congelar();
    const r = calcularCheckoutV2(
      [item({ quantidade: 1, preco: { ...item().preco, precoUnitarioCentavos: centavos(100) } })],
      {
        ...REGISTROS_DO_CHECKOUT,
        contexto: {
          origemId: 'orig-1',
          regra: regraBase({ descontoPadrao: null, comissao: null }),
          promocoes: [
            promo({ id: 'inativa', ativo: false }),
            promo({ id: 'outraOrigem', origemIds: ['x'] }),
            promo({ id: 'minimoMaior', quantidadeMinima: 5 }),
            promo({ id: 'arredondaZero', desconto: { modo: 'percentual', bp: bp(1) } }),
          ],
          // Só as formas do registro, desligadas: a forma `vale` não tem configuração.
          pagamentos: configDeTeste(),
          formaId: 'vale',
        },
        descontoManual: { modo: 'valor', centavos: centavos(0) },
        descontosDesligados: [],
      },
      etapas,
    );
    expect(r.totalCentavos).toBe(100);
    expect(r.comissoes).toEqual([]);

    // Forma desconhecida mas presente no mapa de pagamentos (fallback de nome) e promoção sem desconto aplicado com restante 0
    const pagCustom = {
      vale: {
        taxa: { ativo: true, ajuste: { modo: 'valor' as const, centavos: centavos(200) } },
        desconto: { ativo: true, ajuste: { modo: 'valor' as const, centavos: centavos(50) } },
      },
    };
    const r2 = calcularCheckoutV2(
      [item({ quantidade: 1, preco: { ...item().preco, precoUnitarioCentavos: centavos(100) } })],
      {
        ...REGISTROS_DO_CHECKOUT,
        contexto: {
          origemId: null,
          regra: null,
          promocoes: [promo({ id: 'total100', desconto: { modo: 'valor', centavos: centavos(100) } })],
          pagamentos: pagCustom,
          formaId: 'vale',
        },
        descontoManual: null,
        descontosDesligados: [],
      },
    );
    expect(r2.totalCentavos).toBe(0);
    expect(r2.liquidoCentavos).toBe(-200);

    const estadoVazio = estadoInicialDaCascata([]);
    expect(aplicarDescontoNosItens(estadoVazio, [], centavos(10)).alocadoPorItem).toEqual([]);
    expect(chaveDoAjusteV2('MANUAL', null)).toBe('manual');
    expect(chaveDoAjusteV2('PROMOCAO', null)).toBe('promocao:');
    expect(chaveDoAjusteV2('DESCONTO_REGRA', null)).toBe('regra:');
    expect(chaveDoAjusteV2('FORMA_PAGAMENTO', null)).toBe('forma:');
  });

  it('propriedades (fast-check, §5.6)', () => {
    const arbItem = fc.record({
      produtoId: fc.constantFrom('p1', 'p2', 'p3'),
      nome: fc.constant('Item'),
      quantidade: fc.integer({ min: 1, max: 5 }),
      precoCentavos: fc.integer({ min: 0, max: 20_000 }),
      categoriaId: fc.constantFrom('cat-a', 'cat-b', null),
      colecaoId: fc.constantFrom('col-a', null),
    });
    const arbAjuste = fc.oneof(
      fc.record({ modo: fc.constant('valor' as const), centavos: fc.integer({ min: 0, max: 10_000 }).map(centavos) }),
      fc.record({ modo: fc.constant('percentual' as const), bp: fc.integer({ min: 0, max: 10_000 }).map(bp) }),
    );
    fc.assert(
      fc.property(
        fc.array(arbItem, { minLength: 0, maxLength: 6 }),
        fc.array(arbAjuste, { minLength: 0, maxLength: 3 }),
        arbAjuste,
        arbAjuste,
        fc.option(arbAjuste, { nil: null }),
        fc.integer({ min: 0, max: 15 }),
        (itensBrutos, promosAjustes, regraDesc, formaDesc, manual, maskDesligados) => {
          const itens: ItemDoCarrinho[] = itensBrutos.map((x) => ({
            produtoId: x.produtoId,
            nome: x.nome,
            quantidade: x.quantidade,
            preco: {
              precoUnitarioCentavos: centavos(x.precoCentavos),
              precoTabelaCentavos: centavos(x.precoCentavos),
              origemPreco: 'TABELA',
              regraId: null,
              regraNome: null,
            },
            precoCustoCentavos: centavos(0),
            categoriaId: x.categoriaId,
            colecaoId: x.colecaoId,
          }));
          const promocoes: Promocao[] = promosAjustes.map((d, idx) =>
            promo({
              id: `pr-${idx}`,
              ordem: idx,
              desconto: d,
              tipoAlvo: idx === 0 ? 'geral' : 'categoria',
              alvoIds: ['cat-a'],
            }),
          );
          const contexto = {
            origemId: 'orig-1',
            regra: regraBase({ descontoPadrao: regraDesc }),
            promocoes,
            pagamentos: {
              pix: {
                taxa: { ativo: false, ajuste: { modo: 'valor' as const, centavos: centavos(0) } },
                desconto: { ativo: true, ajuste: formaDesc },
              },
            },
            formaId: 'pix',
          };
          const ligados = calcularCheckoutV2(itens, {
            ...REGISTROS_DO_CHECKOUT,
            contexto,
            descontoManual: manual,
            descontosDesligados: [],
          });
          const ligadosRepetido = calcularCheckoutV2(itens, {
            ...REGISTROS_DO_CHECKOUT,
            contexto,
            descontoManual: manual,
            descontosDesligados: [],
          });
          expect(ligados).toEqual(ligadosRepetido);
          expect(ligados.totalCentavos).toBeGreaterThanOrEqual(0);
          const somaAlocada = ligados.itens.reduce((t, i) => t + i.descontoAlocadoCentavos, 0);
          const somaAjustes = ligados.ajustes.reduce((t, a) => t + a.valorCentavos, 0);
          expect(somaAlocada).toBe(ligados.descontoCentavos);
          expect(somaAjustes).toBe(ligados.descontoCentavos);
          for (const it of ligados.itens) {
            expect(it.totalCentavos).toBeGreaterThanOrEqual(0);
            expect(it.subtotalCentavos - it.descontoAlocadoCentavos).toBe(it.totalCentavos);
          }
          for (const aj of ligados.ajustes) expect(aj.valorCentavos).toBeLessThanOrEqual(aj.baseCentavos);

          const chavesAuto = ligados.ajustes.filter((a) => a.automatico).map((a) => a.chave);
          const desligados = chavesAuto.filter((_, i) => (maskDesligados & (1 << i)) !== 0);
          const comDesligados = calcularCheckoutV2(itens, {
            ...REGISTROS_DO_CHECKOUT,
            contexto,
            descontoManual: manual,
            descontosDesligados: desligados,
          });
          expect(comDesligados.totalCentavos).toBeGreaterThanOrEqual(ligados.totalCentavos);
        },
      ),
    );
  });
});
