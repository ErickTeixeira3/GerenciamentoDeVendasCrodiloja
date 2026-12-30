import { describe, expect, it } from 'vitest';

import { configDeTeste, pct } from '../../../../../tests/suporte/entidades';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import {
  alterarPrecoEditavel,
  alterarQuantidadeEditavel,
  calcularEdicaoV2,
  itemEditavelNovo,
  normalizarOrigemPrecoV2,
  reaplicarPrecosDaOrigem,
  type ItemEditavelV2,
} from './edicaoV2';
import { REGISTROS } from '../../../../../tests/suporte/registros';

const regraFeira: RegraDePreco = {
  id: 'o1',
  origemId: 'o1',
  origemNome: 'Feira',
  ativo: true,
  comissao: { modo: 'percentual', bp: bp(500) },
  descontoPadrao: { modo: 'percentual', bp: bp(1000) },
  precosPorProduto: { p1: centavos(800), p2: centavos(400) },
  precosPorColecao: {},
  precosPorCategoria: {},
};

const regraLoja: RegraDePreco = {
  id: 'o2',
  origemId: 'o2',
  origemNome: 'Loja',
  ativo: true,
  comissao: { modo: 'valor', centavos: centavos(150) },
  descontoPadrao: null,
  precosPorProduto: { p1: centavos(900) },
  precosPorColecao: {},
  precosPorCategoria: {},
};

const pagamentos = configDeTeste({
  pix: { desconto: { ativo: true, ajuste: pct(10) } },
  debito: { taxa: { ativo: true, ajuste: pct(2) } },
});

const promos: Promocao[] = [
  {
    id: 'pr1',
    nome: 'Leve 3 Bottons',
    ativo: true,
    tipoAlvo: 'categoria',
    alvoIds: ['c1'],
    quantidadeMinima: 3,
    modoAplicacao: 'lote',
    desconto: { modo: 'valor', centavos: centavos(500) },
    origemIds: null,
    ordem: 1,
  },
];

const itemGravado = (extra: Partial<ItemEditavelV2> = {}): ItemEditavelV2 => ({
  produtoId: 'p1',
  varianteId: 'p1',
  produtoVersao: 1,
  tipoProduto: 'simples',
  nome: 'Botton',
  varianteDescricao: '',
  categoriaId: 'c1',
  categoriaNome: 'Bottons',
  colecaoId: 'k1',
  colecaoNome: 'Aurora',
  unidade: 'un',
  quantidade: 2,
  precoTabelaCentavos: centavos(1000),
  precoUnitarioCentavos: centavos(800),
  origemPreco: 'REGRA_PRODUTO',
  custoUnitarioCentavos: centavos(300),
  ...extra,
});

describe('edicaoV2 (F7-T04; §5.7, A9, S-03, S-04)', () => {
  it('normaliza a origem do preço gravada e resolve o preço do item novo na regra da época', () => {
    expect(normalizarOrigemPrecoV2('EDICAO_MANUAL')).toBe('MANUAL');
    expect(normalizarOrigemPrecoV2('REGRA_PRODUTO')).toBe('REGRA_PRODUTO');
    expect(normalizarOrigemPrecoV2('')).toBe('TABELA');

    const novo = itemEditavelNovo(
      {
        produtoId: 'p2',
        versao: 3,
        nome: 'Adesivo',
        precoTabelaCentavos: centavos(500),
        categoriaId: 'c2',
        colecaoId: null,
        ativo: false,
        tipo: 'simples',
        unidade: 'un',
        custoUnitarioCentavos: centavos(100),
      },
      regraFeira,
      REGISTROS.elosDePreco,
      { categoriaNome: 'Adesivos' },
    );
    expect(novo).toMatchObject({
      produtoVersao: 3,
      precoTabelaCentavos: 500,
      precoUnitarioCentavos: 400,
      origemPreco: 'REGRA_PRODUTO',
      categoriaNome: 'Adesivos',
    });

    const editado = alterarPrecoEditavel(alterarQuantidadeEditavel(novo, 0), centavos(450));
    expect(editado).toMatchObject({ quantidade: 1, precoUnitarioCentavos: 450, origemPreco: 'MANUAL' });
  });

  it('S-03: trocar de origem mantém preços dos itens até reaplicarPrecosDaOrigem', () => {
    const itens = [itemGravado()];
    const r = calcularEdicaoV2(
      {
        legado: false,
        versaoMotor: 'checkout@2',
        semContextoHistorico: false,
        origemId: 'o2',
        origemOriginalId: 'o1',
        formaId: 'debito',
        formaOriginalId: 'debito',
        itens,
        descontoManual: null,
        descontoOriginalCentavos: centavos(0),
        taxaOriginalCentavos: centavos(0),
        comissaoOriginalCentavos: centavos(0),
        descontosDesligados: [],
        descontoEditadoManualmente: false,
        contexto: { regra: regraLoja, promocoes: [], pagamentos },
      },
      REGISTROS,
    );
    // Preço unitário continua 800 (S-03); comissão passa a ser a da nova origem (R$ 1,50)
    expect(r.itens[0]?.precoUnitarioCentavos).toBe(800);
    expect(r.subtotalCentavos).toBe(1600);
    expect(r.comissaoCentavos).toBe(150);

    const reaplicados = reaplicarPrecosDaOrigem(
      itens,
      regraLoja,
      REGISTROS.elosDePreco,
      new Map([['p1', centavos(1100)]]),
    );
    expect(reaplicados[0]).toMatchObject({
      precoTabelaCentavos: 1100,
      precoUnitarioCentavos: 900,
      origemPreco: 'REGRA_PRODUTO',
    });
  });

  it('checkout@2: recalcula promoções ao mudar quantidade, troca de forma (A9) e respeita desligados', () => {
    const r = calcularEdicaoV2(
      {
        legado: false,
        versaoMotor: 'checkout@2',
        semContextoHistorico: false,
        origemId: 'o1',
        origemOriginalId: 'o1',
        formaId: 'pix',
        formaOriginalId: 'debito',
        itens: [itemGravado({ quantidade: 3 })], // subtotal 2400 -> promo -500 (1900) -> regra 10% (-190 -> 1710) -> pix desligado -> manual 10 = 1700
        descontoManual: { modo: 'valor', centavos: centavos(10) },
        descontoOriginalCentavos: centavos(0),
        taxaOriginalCentavos: centavos(32),
        comissaoOriginalCentavos: centavos(0),
        descontosDesligados: ['forma:pix'],
        descontoEditadoManualmente: false,
        contexto: { regra: regraFeira, promocoes: promos, pagamentos },
      },
      REGISTROS,
    );
    expect(r.subtotalCentavos).toBe(2400);
    expect(r.descontoCentavos).toBe(700);
    expect(r.totalCentavos).toBe(1700);
    expect(r.taxaCentavos).toBe(0); // pix tem taxa 0 no lugar de debito 2%
    expect(r.comissaoCentavos).toBe(85); // 5% de 1700
    expect(r.lucroEstimadoCentavos).toBe(715); // 1700 - 900 - 0 - 85
  });

  it('checkout@1 não-legado também recalcula promoções, forma, taxa e comissão', () => {
    const comForma = (formaId: string) =>
      calcularEdicaoV2(
        {
          legado: false,
          versaoMotor: 'checkout@1',
          semContextoHistorico: false,
          origemId: 'o1',
          origemOriginalId: 'o1',
          formaId,
          formaOriginalId: 'pix',
          itens: [itemGravado({ quantidade: 3 })],
          descontoManual: null,
          descontoOriginalCentavos: centavos(0),
          taxaOriginalCentavos: centavos(0),
          comissaoOriginalCentavos: centavos(0),
          descontosDesligados: [],
          descontoEditadoManualmente: false,
          contexto: { regra: regraFeira, promocoes: promos, pagamentos },
        },
        REGISTROS,
      );
    const r = comForma('pix');
    // subtotal 2400 -> promo 500 (1900) -> pix 10% (190) -> total 1710, comissao 5% = 86
    expect(r.totalCentavos).toBe(1710);
    expect(r.comissaoCentavos).toBe(86);
    expect(r.ajustes.map((a) => a.tipo)).toEqual(['PROMOCAO', 'FORMA_PAGAMENTO']);

    // A forma sem desconto não deixa ajuste: 1900, com a taxa de 2% do débito.
    const semDescontoDaForma = comForma('debito');
    expect(semDescontoDaForma).toMatchObject({ totalCentavos: 1900, taxaCentavos: 38 });
    expect(semDescontoDaForma.ajustes.map((a) => a.tipo)).toEqual(['PROMOCAO']);
  });

  it('S-04/A9 legado ou semContextoHistorico: mantém desconto gravado e recalcula taxa só ao trocar forma', () => {
    const semTroca = calcularEdicaoV2(
      {
        legado: true,
        versaoMotor: 'checkout@1',
        semContextoHistorico: true,
        origemId: 'o1',
        origemOriginalId: 'o1',
        formaId: 'pix',
        formaOriginalId: 'pix',
        itens: [itemGravado()],
        descontoManual: null,
        descontoOriginalCentavos: centavos(300),
        taxaOriginalCentavos: centavos(50),
        comissaoOriginalCentavos: centavos(80),
        descontosDesligados: [],
        descontoEditadoManualmente: false,
        contexto: { regra: null, promocoes: [], pagamentos },
      },
      REGISTROS,
    );
    expect(semTroca).toMatchObject({
      subtotalCentavos: 1600,
      descontoCentavos: 300,
      totalCentavos: 1300,
      taxaCentavos: 50,
      comissaoCentavos: 80,
    });

    const comTrocaFormaEDesconto = calcularEdicaoV2(
      {
        legado: true,
        versaoMotor: 'checkout@1',
        semContextoHistorico: true,
        origemId: 'o2',
        origemOriginalId: 'o1',
        formaId: 'debito',
        formaOriginalId: 'pix',
        itens: [itemGravado()],
        descontoManual: { modo: 'valor', centavos: centavos(100) },
        descontoOriginalCentavos: centavos(300),
        taxaOriginalCentavos: centavos(50),
        comissaoOriginalCentavos: centavos(80),
        descontosDesligados: [],
        descontoEditadoManualmente: true,
        contexto: { regra: regraLoja, promocoes: [], pagamentos },
      },
      REGISTROS,
    );
    expect(comTrocaFormaEDesconto).toMatchObject({
      subtotalCentavos: 1600,
      descontoCentavos: 100,
      totalCentavos: 1500,
      taxaCentavos: 30, // 2% de 1500
      comissaoCentavos: 150,
    });
  });

  it('cobre alterações de item, fallback sem regra e modo manual em checkout@1', () => {
    const novo = itemEditavelNovo(
      {
        produtoId: 'p9',
        versao: 2,
        nome: 'Novo',
        precoTabelaCentavos: centavos(500),
        categoriaId: null,
        colecaoId: null,
        ativo: true,
        tipo: '',
        unidade: '',
      },
      null,
      REGISTROS.elosDePreco,
      { categoriaNome: 'Avulso', colecaoNome: 'Verão' },
    );
    expect(novo).toMatchObject({
      tipoProduto: 'simples',
      unidade: 'un',
      custoUnitarioCentavos: 0,
      categoriaNome: 'Avulso',
    });
    expect(alterarQuantidadeEditavel(novo, 0).quantidade).toBe(1);
    expect(alterarPrecoEditavel(novo, centavos(450)).origemPreco).toBe('MANUAL');
    expect(reaplicarPrecosDaOrigem([novo], regraFeira, REGISTROS.elosDePreco)[0]!.precoTabelaCentavos).toBe(500);

    const v1ManualPositivo = calcularEdicaoV2(
      {
        legado: false,
        versaoMotor: 'checkout@1',
        semContextoHistorico: false,
        origemId: 'o1',
        origemOriginalId: 'o1',
        formaId: 'debito',
        formaOriginalId: 'debito',
        itens: [itemGravado({ quantidade: 2 })],
        descontoManual: { modo: 'valor', centavos: centavos(200) },
        descontoOriginalCentavos: centavos(0),
        taxaOriginalCentavos: centavos(0),
        comissaoOriginalCentavos: centavos(0),
        descontosDesligados: [],
        descontoEditadoManualmente: true,
        contexto: { regra: null, promocoes: [], pagamentos },
      },
      REGISTROS,
    );
    expect(v1ManualPositivo.ajustes.map((a) => a.tipo)).toEqual(['MANUAL']);

    const v1ManualZero = calcularEdicaoV2(
      {
        legado: false,
        versaoMotor: 'checkout@1',
        semContextoHistorico: false,
        origemId: 'o1',
        origemOriginalId: 'o1',
        formaId: 'debito',
        formaOriginalId: 'debito',
        itens: [itemGravado({ quantidade: 2 })],
        descontoManual: { modo: 'valor', centavos: centavos(0) },
        descontoOriginalCentavos: centavos(0),
        taxaOriginalCentavos: centavos(0),
        comissaoOriginalCentavos: centavos(0),
        descontosDesligados: [],
        descontoEditadoManualmente: true,
        contexto: { regra: null, promocoes: [], pagamentos },
      },
      REGISTROS,
    );
    expect(v1ManualZero.ajustes).toEqual([]);

    const legadoManualZerado = calcularEdicaoV2(
      {
        legado: true,
        versaoMotor: 'checkout@1',
        semContextoHistorico: true,
        origemId: 'o2',
        origemOriginalId: 'o1',
        formaId: 'pix',
        formaOriginalId: 'pix',
        itens: [itemGravado()],
        descontoManual: null,
        descontoOriginalCentavos: centavos(300),
        taxaOriginalCentavos: centavos(10),
        comissaoOriginalCentavos: centavos(50),
        descontosDesligados: [],
        descontoEditadoManualmente: true,
        ajustesOriginais: [
          {
            chave: 'manual',
            tipo: 'MANUAL',
            refId: null,
            nome: 'Manual',
            config: null,
            baseCentavos: 1600,
            valorCentavos: 300,
            automatico: false,
          },
        ],
        contexto: { regra: null, promocoes: [], pagamentos },
      },
      REGISTROS,
    );
    expect(legadoManualZerado).toMatchObject({ descontoCentavos: 0, comissaoCentavos: 0, ajustes: [] });
  });
});
