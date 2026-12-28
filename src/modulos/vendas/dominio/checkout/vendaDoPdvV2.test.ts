import { describe, expect, it } from 'vitest';
import { configDeTeste, pct } from '../../../../../tests/suporte/entidades';
import type { OrigemPreco } from '@modulos/precificacao/publico/dominio';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import type { ItemDoCarrinho } from './carrinho';
import { calcularCheckoutV2 } from './checkoutV2';
import { vendaDoPdvV2 } from './vendaDoPdvV2';
import { REGISTROS_DO_CHECKOUT } from '../../../../../tests/suporte/registros';

describe('vendaDoPdvV2', () => {
  it('monta payload checkout@2 removendo desligados da lista de ajustes e mapeando origemPreco', () => {
    const itens: ItemDoCarrinho[] = [
      {
        produtoId: 'p1',
        nome: 'Chaveiro',
        quantidade: 2,
        preco: {
          precoUnitarioCentavos: centavos(2000),
          precoTabelaCentavos: centavos(2500),
          origemPreco: 'REGRA_CATEGORIA',
          regraId: 'r1',
          regraNome: 'Regra',
        },
        precoCustoCentavos: centavos(500),
        categoriaId: 'c1',
        colecaoId: null,
      },
      {
        produtoId: 'p2',
        nome: 'Avulso',
        quantidade: 1,
        preco: {
          precoUnitarioCentavos: centavos(1000),
          precoTabelaCentavos: centavos(1000),
          origemPreco: 'DESCONHECIDA' as OrigemPreco,
          regraId: null,
          regraNome: null,
        },
        precoCustoCentavos: centavos(200),
        categoriaId: null,
        colecaoId: null,
      },
    ];
    const checkout = calcularCheckoutV2(itens, {
      ...REGISTROS_DO_CHECKOUT,
      contexto: {
        origemId: 'o1',
        regra: {
          id: 'r1',
          origemId: 'o1',
          origemNome: 'Feira',
          ativo: true,
          comissao: { modo: 'percentual', bp: bp(500) },
          descontoPadrao: { modo: 'percentual', bp: bp(1000) },
          precosPorProduto: {},
          precosPorColecao: {},
          precosPorCategoria: {},
        },
        promocoes: [],
        pagamentos: configDeTeste({ pix: { desconto: { ativo: true, ajuste: pct(10) } } }),
        formaId: 'pix',
      },
      descontoManual: { modo: 'valor', centavos: centavos(500) },
      descontosDesligados: ['regra:r1'],
    });
    const venda = vendaDoPdvV2(checkout, {
      origem: { id: 'o1', nome: 'Feira' },
      deposito: { depositoId: 'd1', depositoNome: 'Loja' },
      regra: null,
      formaId: 'pix',
      descontosDesligados: ['regra:r1'],
      observacoes: '  Obs  ',
      criadoPor: 'v@teste.local',
    });

    expect(venda.versaoMotor).toBe('checkout@2');
    expect(venda.descontosDesligados).toEqual(['regra:r1']);
    expect(venda.ajustes.every((a) => !('desligado' in a))).toBe(true);
    expect(venda.ajustes.map((a) => a.tipo)).toEqual(['FORMA_PAGAMENTO', 'MANUAL']);
    expect(venda.itens[0]?.origemPreco).toBe('REGRA_CATEGORIA');
    expect(venda.itens[1]?.origemPreco).toBe('TABELA');
    expect(venda.itensQtd).toBe(3);
    expect(venda.observacoes).toBe('Obs');
  });
});
