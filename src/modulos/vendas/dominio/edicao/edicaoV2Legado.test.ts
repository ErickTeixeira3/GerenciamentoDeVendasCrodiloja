// Modo legado da edição v2: ajustes gravados e desconto limitado ao subtotal (F11-T04.a, AF-04; §5.7, S-04).
import { describe, expect, it } from 'vitest';

import { configDeTeste, pct } from '../../../../../tests/suporte/entidades';
import { centavos } from '@plataforma/dominio/dinheiro';
import type { AjusteDaVendaV2, ComissaoDaVendaV2 } from '../vendaV2';
import { alterarQuantidadeEditavel, calcularEdicaoV2, type EntradaDaEdicaoV2, type ItemEditavelV2 } from './edicaoV2';
import { REGISTROS } from '../../../../../tests/suporte/registros';

const pagamentos = configDeTeste({ pix: { desconto: { ativo: true, ajuste: pct(10) } } });

const item = (produtoId: string, quantidade: number, unitario: number): ItemEditavelV2 => ({
  produtoId,
  varianteId: produtoId,
  produtoVersao: 1,
  tipoProduto: 'simples',
  nome: produtoId,
  varianteDescricao: '',
  categoriaId: 'c1',
  categoriaNome: 'Bottons',
  colecaoId: null,
  colecaoNome: null,
  unidade: 'un',
  quantidade,
  precoTabelaCentavos: centavos(unitario),
  precoUnitarioCentavos: centavos(unitario),
  origemPreco: 'TABELA',
  custoUnitarioCentavos: centavos(50),
});

const ajuste = (tipo: string, refId: string | null, valorCentavos: number): AjusteDaVendaV2 => ({
  chave: refId ? `${tipo.toLowerCase()}:${refId}` : tipo.toLowerCase(),
  tipo,
  refId,
  nome: tipo,
  config: null,
  baseCentavos: 1800,
  valorCentavos,
  automatico: tipo !== 'MANUAL',
});

// Venda antiga: 2 × R$ 8,00 + 1 × R$ 2,00 = R$ 18,00, com R$ 3,00 de desconto em dois ajustes gravados.
const ORIGINAIS = [ajuste('PROMOCAO', 'pr1', 200), ajuste('FORMA_PAGAMENTO', 'pix', 100)];
const ITENS = [item('p1', 2, 800), item('p2', 1, 200)];

const entrada = (extra: Partial<EntradaDaEdicaoV2> = {}): EntradaDaEdicaoV2 => ({
  legado: true,
  versaoMotor: 'checkout@1',
  semContextoHistorico: true,
  origemId: 'o1',
  origemOriginalId: 'o1',
  formaId: 'pix',
  formaOriginalId: 'pix',
  itens: ITENS,
  descontoManual: null,
  descontoOriginalCentavos: centavos(300),
  taxaOriginalCentavos: centavos(0),
  comissaoOriginalCentavos: centavos(0),
  descontosDesligados: [],
  descontoEditadoManualmente: false,
  ajustesOriginais: ORIGINAIS,
  contexto: { regra: null, promocoes: [], pagamentos },
  ...extra,
});

const fecha = (r: ReturnType<typeof calcularEdicaoV2>) => {
  expect(r.subtotalCentavos - r.descontoCentavos).toBe(r.totalCentavos);
  expect(r.ajustes.reduce((t, a) => t + a.valorCentavos, 0)).toBe(r.descontoCentavos);
  expect(r.itens.reduce((t, i) => t + i.descontoAlocadoCentavos, 0)).toBe(r.descontoCentavos);
};

describe('calcularModoLegado (F11-T04.a, AF-04)', () => {
  it('sem remover itens: preserva os ajustes gravados como estão', () => {
    const r = calcularEdicaoV2(entrada(), REGISTROS);
    expect(r).toMatchObject({ subtotalCentavos: 1800, descontoCentavos: 300, totalCentavos: 1500 });
    expect(r.ajustes).toEqual(ORIGINAIS);
    expect(r.ajustes).not.toBe(ORIGINAIS);
    fecha(r);
  });

  it('ao remover itens, limita o desconto ao subtotal e encolhe os ajustes na proporção', () => {
    const r = calcularEdicaoV2(entrada({ itens: [item('p2', 1, 200)] }), REGISTROS);
    expect(r).toMatchObject({ subtotalCentavos: 200, descontoCentavos: 200, totalCentavos: 0 });
    // 200 dividido entre 200 e 100 pelo maior resto: 133 e 67. Os outros campos ficam como estavam.
    expect(r.ajustes).toEqual([
      { ...ORIGINAIS[0], valorCentavos: 133 },
      { ...ORIGINAIS[1], valorCentavos: 67 },
    ]);
    fecha(r);
  });

  it('o desconto ainda cabe no subtotal menor: nada muda nos ajustes', () => {
    const r = calcularEdicaoV2(entrada({ itens: [item('p1', 2, 800)] }), REGISTROS);
    expect(r).toMatchObject({ subtotalCentavos: 1600, descontoCentavos: 300, totalCentavos: 1300 });
    expect(r.ajustes).toEqual(ORIGINAIS);
    fecha(r);
  });

  it('um desconto manual em valor acima do subtotal também é limitado', () => {
    const r = calcularEdicaoV2(
      entrada({
        itens: [item('p2', 1, 200)],
        descontoManual: { modo: 'valor', centavos: centavos(500) },
        descontoEditadoManualmente: true,
      }),
      REGISTROS,
    );
    expect(r).toMatchObject({ subtotalCentavos: 200, descontoCentavos: 200, totalCentavos: 0 });
    expect(r.ajustes).toMatchObject([{ tipo: 'MANUAL', baseCentavos: 200, valorCentavos: 200 }]);
    fecha(r);
  });
});

describe('a comissão gravada (F15-T05.b, AF-60)', () => {
  const GRAVADA: ComissaoDaVendaV2 = {
    tipo: 'origem',
    refId: 'o1',
    beneficiarioUid: null,
    config: pct(5),
    baseCentavos: 1500,
    valorCentavos: 75,
  };
  const comComissao = (extra: Partial<EntradaDaEdicaoV2> = {}) =>
    calcularEdicaoV2(
      entrada({ comissaoOriginalCentavos: centavos(75), comissoesOriginais: [GRAVADA], ...extra }),
      REGISTROS,
    );

  it('sem regra com comissão, fica como estava, com a linha dela: o valor e a soma das linhas batem', () => {
    const r = comComissao();
    expect(r.comissaoCentavos).toBe(75);
    expect(r.comissoes).toEqual([GRAVADA]);
  });

  it('trocar a origem não leva a comissão da anterior', () => {
    expect(comComissao({ origemId: 'o2' })).toMatchObject({ comissaoCentavos: 0, comissoes: [] });
  });
});

describe('a quantidade editada (F15-T05.b, AF-61; D-33, VENEDI-05)', () => {
  it.each([
    [3, 3],
    [1.5, 1],
    [2.99, 2],
    [0, 1],
    [-4, 1],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
  ])('%s vira %s', (digitada, esperada) => {
    expect(alterarQuantidadeEditavel(item('p1', 1, 800), digitada).quantidade).toBe(esperada);
  });
});
