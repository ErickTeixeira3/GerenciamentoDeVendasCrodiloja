import { describe, expect, it } from 'vitest';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { descreverPromocao } from './descricao';
import { linhaDeItemV1, promocaoDeDocumentoV2, promocaoDeLegado } from './legado';
import {
  calcularPromocoesV1,
  criarEstrategiasV1,
  ordenarPromocoes,
  type LinhaParaPromocao,
  type Promocao,
} from './promocao';

const promo = (extra: Partial<Promocao> = {}): Promocao => ({
  id: 'p',
  nome: 'Combo',
  ativo: true,
  tipoAlvo: 'categoria',
  alvoIds: ['adesivo'],
  quantidadeMinima: 3,
  modoAplicacao: 'lote',
  desconto: { modo: 'valor', centavos: centavos(500) },
  origemIds: null,
  ...extra,
});

const linha = (extra: Partial<LinhaParaPromocao> = {}): LinhaParaPromocao => ({
  produtoId: 'a1',
  categoriaId: 'adesivo',
  colecaoId: 'anime',
  quantidade: 1,
  subtotalCentavos: centavos(1000),
  ...extra,
});

describe('calcularPromocoesV1 (PDVVEN-11)', () => {
  it('lote em R$: floor(q/N) × v, com o multiplicador', () => {
    const r = calcularPromocoesV1([linha({ quantidade: 7, subtotalCentavos: centavos(7000) })], [promo()], null);
    expect(r).toEqual({
      totalCentavos: 1000,
      aplicadas: [{ id: 'p', nome: 'Combo', descontoCentavos: 1000, quantidadeCasada: 7, multiplicador: 2 }],
    });
  });

  it('lote em %: sobre o preço médio dos grupos completos', () => {
    // 7 itens, R$ 70; 10% em 6 de 7 → 70 × 6/7 × 10% = R$ 6,00
    const pct = promo({ desconto: { modo: 'percentual', bp: bp(1000) } });
    expect(
      calcularPromocoesV1([linha({ quantidade: 7, subtotalCentavos: centavos(7000) })], [pct], null).totalCentavos,
    ).toBe(600);
  });

  it('atingiu: R$ uma vez; % sobre o subtotal do alvo', () => {
    const linhas = [linha({ quantidade: 4, subtotalCentavos: centavos(4000) })];
    expect(calcularPromocoesV1(linhas, [promo({ modoAplicacao: 'atingiu' })], null).aplicadas[0]?.multiplicador).toBe(
      1,
    );
    expect(calcularPromocoesV1(linhas, [promo({ modoAplicacao: 'atingiu' })], null).totalCentavos).toBe(500);
    const pct = promo({ modoAplicacao: 'atingiu', desconto: { modo: 'percentual', bp: bp(1250) } });
    expect(calcularPromocoesV1(linhas, [pct], null).totalCentavos).toBe(500);
  });

  it('teto no subtotal do alvo, acumulando entre promoções (M17)', () => {
    const linhas = [linha({ quantidade: 3, subtotalCentavos: centavos(300) })];
    const r = calcularPromocoesV1(linhas, [promo({ id: 'x' }), promo({ id: 'y' })], null);
    expect(r.aplicadas.map((a) => a.descontoCentavos)).toEqual([300, 300]);
    expect(r.totalCentavos).toBe(600);
  });

  it('alvos: geral, categoria, coleção, produto e desconhecido', () => {
    const linhas = [
      linha({ quantidade: 2 }),
      linha({ produtoId: 'b', categoriaId: null, colecaoId: null, quantidade: 2 }),
    ];
    const casou = (p: Partial<Promocao>) =>
      calcularPromocoesV1(linhas, [promo({ quantidadeMinima: 1, modoAplicacao: 'atingiu', ...p })], null).aplicadas[0]
        ?.quantidadeCasada;
    expect(casou({ tipoAlvo: 'geral' })).toBe(4);
    expect(casou({ tipoAlvo: 'categoria' })).toBe(2);
    expect(casou({ tipoAlvo: 'colecao', alvoIds: ['anime'] })).toBe(2);
    expect(casou({ tipoAlvo: 'produto', alvoIds: ['b'] })).toBe(2);
    expect(casou({ tipoAlvo: 'outro' })).toBeUndefined();
  });

  it('pula inativa, fora da origem, sem desconto, abaixo do mínimo e desconto que arredonda para 0', () => {
    const linhas = [linha({ quantidade: 3, subtotalCentavos: centavos(3) })];
    const nada = (p: Partial<Promocao>, origem: string | null = 'feira') =>
      calcularPromocoesV1(linhas, [promo(p)], origem).aplicadas;
    expect(nada({ ativo: false })).toEqual([]);
    expect(nada({ origemIds: ['outra'] })).toEqual([]);
    expect(nada({ origemIds: ['feira'] }, null)).toEqual([]);
    expect(nada({ origemIds: ['feira'] }, '')).toEqual([]);
    expect(nada({ origemIds: ['feira'] })).toHaveLength(1);
    expect(nada({ desconto: { modo: 'valor', centavos: centavos(0) } })).toEqual([]);
    expect(nada({ desconto: { modo: 'percentual', bp: bp(0) } })).toEqual([]);
    expect(nada({ quantidadeMinima: 4 })).toEqual([]);
    expect(nada({ modoAplicacao: 'atingiu', desconto: { modo: 'percentual', bp: bp(1) } })).toEqual([]);
    expect(calcularPromocoesV1([], [promo()], null)).toEqual({ totalCentavos: 0, aplicadas: [] });
  });

  it('um tipo novo entra pelo registro, sem editar o motor (plano §4.8)', () => {
    const estrategias = criarEstrategiasV1().registrar('leve3pague2', {
      calcular: ({ quantidade, subtotalCentavos }) => ({
        descontoCentavos: centavos(Math.floor(quantidade / 3) * Math.round(subtotalCentavos / quantidade)),
        multiplicador: Math.floor(quantidade / 3),
      }),
      descreverCondicao: () => 'Leve 3, pague 2',
    });
    const r = calcularPromocoesV1(
      [linha({ quantidade: 3, subtotalCentavos: centavos(3000) })],
      [promo({ modoAplicacao: 'leve3pague2' })],
      null,
      estrategias,
    );
    expect(r.totalCentavos).toBe(1000);
    expect(descreverPromocao(promo({ modoAplicacao: 'leve3pague2' }), estrategias).condicao).toBe('Leve 3, pague 2');
  });
});

describe('descreverPromocao (REGRA-21)', () => {
  it('condição da estratégia, desconto e alvo', () => {
    expect(descreverPromocao(promo())).toEqual({
      condicao: 'A cada 3 itens',
      desconto: 'R$ 5,00',
      alvo: 'CATEGORIA (1)',
    });
    expect(
      descreverPromocao(
        promo({ modoAplicacao: 'atingiu', tipoAlvo: 'geral', desconto: { modo: 'percentual', bp: bp(1250) } }),
      ),
    ).toEqual({ condicao: 'A partir de 3 itens', desconto: '12.5%', alvo: 'Todo o Carrinho' });
    expect(descreverPromocao(promo({ modoAplicacao: 'atingiu', tipoAlvo: 'colecao', alvoIds: ['c1'] })).alvo).toBe(
      'COLEÇÃO (1)',
    );
    expect(descreverPromocao(promo({ tipoAlvo: 'outro' as 'geral' })).alvo).toBe('OUTRO (1)');
    expect(descreverPromocao(promo({ modoAplicacao: 'sumiu' })).condicao).toBe('');
  });

  it('com campos ausentes, o texto segue o que o motor aplica', () => {
    expect(descreverPromocao(promocaoDeLegado({ valorDesconto: 2 }))).toEqual({
      condicao: 'A cada 1 itens',
      desconto: 'R$ 2,00',
      alvo: 'CATEGORIA (0)',
    });
  });
});

describe('formato de hoje', () => {
  it('promocaoDeLegado: padrões do motor e o sentinela "todas"', () => {
    expect(promocaoDeLegado({})).toEqual({
      id: '',
      nome: '',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: [],
      quantidadeMinima: 1,
      modoAplicacao: 'lote',
      desconto: { modo: 'valor', centavos: 0 },
      origemIds: null,
    });
    const p = promocaoDeLegado({
      id: 'x',
      nome: 'N',
      ativo: false,
      tipoAlvo: 'produto',
      alvoIds: ['a'],
      quantidadeMinima: '0',
      modoAplicacao: 'qualquer',
      tipoDesconto: 'pct',
      valorDesconto: '12.5',
      origemIds: ['o1'],
    });
    expect(p).toMatchObject({ ativo: false, quantidadeMinima: 1, modoAplicacao: 'atingiu', origemIds: ['o1'] });
    expect(p.desconto).toEqual({ modo: 'percentual', bp: 1250 });
    expect(promocaoDeLegado({ origemIds: ['o1', 'todas'], quantidadeMinima: 3 }).origemIds).toBeNull();
    expect(promocaoDeLegado({ quantidadeMinima: 3 }).quantidadeMinima).toBe(3);
  });

  it('linhaDeItemV1', () => {
    expect(linhaDeItemV1({ produtoId: 'p', categoriaId: '', colecaoId: 'c', quantidade: 2, subtotal: 19.9 })).toEqual({
      produtoId: 'p',
      categoriaId: null,
      colecaoId: 'c',
      quantidade: 2,
      subtotalCentavos: 1990,
    });
    expect(linhaDeItemV1({ categoriaId: 'k' })).toMatchObject({
      produtoId: '',
      categoriaId: 'k',
      quantidade: 0,
      subtotalCentavos: 0,
    });
  });

  it('ordenarPromocoes e promocaoDeLegado preservam ordem numérica e desempate por id', () => {
    const ordenada = ordenarPromocoes([
      promo({ id: 'c' }),
      promo({ id: 'b', ordem: 10 }),
      promo({ id: 'a', ordem: 10 }),
      promo({ id: 'd', ordem: 2 }),
      promo({ id: 'e' }),
    ]);
    expect(ordenada.map((p) => p.id)).toEqual(['d', 'a', 'b', 'c', 'e']);
    expect(promocaoDeLegado({ ordem: 5 }).ordem).toBe(5);
    expect(promocaoDeLegado({ ordem: Number.NaN }).ordem).toBeUndefined();
  });

  it('promocaoDeDocumentoV2 converte promoção v2 com escopo, desconto e ordem', () => {
    expect(
      promocaoDeDocumentoV2('pr1', {
        nome: 'Combo',
        ativo: true,
        tipoAlvo: 'categoria',
        alvoIds: ['c1'],
        quantidadeMinima: 3,
        modoAplicacao: 'atingiu',
        desconto: { modo: 'percentual', bp: 1000 },
        escopo: { lojaIds: null, origemIds: ['o1'] },
        ordem: 2,
      }),
    ).toEqual({
      id: 'pr1',
      nome: 'Combo',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: ['c1'],
      quantidadeMinima: 3,
      modoAplicacao: 'atingiu',
      desconto: { modo: 'percentual', bp: 1000 },
      origemIds: ['o1'],
      ordem: 2,
    });
    expect(promocaoDeDocumentoV2('pr2', { desconto: { modo: 'valor', centavos: 500 } })).toMatchObject({
      origemIds: null,
      modoAplicacao: 'lote',
      desconto: { modo: 'valor', centavos: 500 },
    });
  });
});
