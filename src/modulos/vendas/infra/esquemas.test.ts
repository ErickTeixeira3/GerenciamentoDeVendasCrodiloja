// Contrato dos esquemas v2 das vendas (F6-T01.b; plano §5.2, "Venda v2").
import { describe, expect, it } from 'vitest';

import {
  conferirContratoDoEsquema,
  INSTANTE_NEUTRO,
  METADADOS_NEUTROS,
  REGISTRO_NEUTRO,
} from '../../../../tests/suporte/esquemas';
import { ESQUEMA_DA_VENDA, ESQUEMA_DO_CUSTO_DA_VENDA } from './esquemas';

const ITEM = {
  produtoId: 'p1',
  varianteId: 'p1',
  produtoVersao: 1,
  tipoProduto: 'simples',
  nome: 'Camiseta',
  varianteDescricao: '',
  categoriaId: 'c1',
  categoriaNome: 'Blusas',
  colecaoId: null,
  colecaoNome: null,
  unidade: 'un',
  quantidade: 2,
  precoTabelaCentavos: 5000,
  precoUnitarioCentavos: 4000,
  origemPreco: 'REGRA_CATEGORIA',
  subtotalCentavos: 8000,
  descontoAlocadoCentavos: 1000,
  totalCentavos: 7000,
};

const VENDA = {
  ...METADADOS_NEUTROS,
  codigo: 'ABC123',
  status: 'ativa',
  registradaEm: INSTANTE_NEUTRO,
  vendedorUid: 'uid-1',
  vendedorNome: 'Vendedora',
  appVersao: '0.0.0+abc1234',
  versaoMotor: 'checkout@2',
  canal: 'pdv',
  origemId: 'o1',
  origemNome: 'Feira',
  edicaoId: null,
  depositoId: 'd1',
  depositoNome: 'Loja',
  caixaId: null,
  pagamentos: [{ forma: 'pix', valorCentavos: 7000, parcelas: 1, transacao: null }],
  contextoPreco: { regra: { id: 'o1', versao: 1 }, promocoes: [], pagamentos: { versao: 1 } },
  descontosDesligados: [],
  clienteId: null,
  documentoFiscal: null,
  itens: [ITEM],
  ajustes: [
    {
      chave: 'DESCONTO_REGRA:o1',
      tipo: 'DESCONTO_REGRA',
      refId: 'o1',
      nome: 'Feira',
      config: { modo: 'valor', centavos: 1000 },
      baseCentavos: 8000,
      valorCentavos: 1000,
      automatico: true,
    },
  ],
  comissoes: [
    {
      tipo: 'origem',
      refId: 'o1',
      beneficiarioUid: null,
      config: { modo: 'percentual', bp: 1000 },
      baseCentavos: 7000,
      valorCentavos: 700,
    },
  ],
  subtotalCentavos: 8000,
  descontoCentavos: 1000,
  totalCentavos: 7000,
  taxaCentavos: 0,
  comissaoCentavos: 700,
  liquidoCentavos: 7000,
  itensQtd: 2,
  estoqueAplicado: [{ varianteId: 'p1', depositoId: 'd1', loteId: null, quantidade: 2 }],
  categoriaIds: ['c1'],
  colecaoIds: [],
  semCategoria: false,
  semColecao: true,
  observacoes: '',
  cancelamento: null,
  legado: false,
};

describe('esquemas v2 das vendas (contrato)', () => {
  it('Vendas: sem custo (D-29), um pagamento só (D-55), reservados nulos (D-52)', () => {
    conferirContratoDoEsquema(ESQUEMA_DA_VENDA, VENDA, {
      itens: [],
      pagamentos: [],
      clienteId: 'cliente-1',
      totalCentavos: 70.0001,
      cancelamento: { em: INSTANTE_NEUTRO },
      contextoPreco: { regra: null, promocoes: [] },
    });
    const doisPagamentos = [VENDA.pagamentos[0], { forma: 'dinheiro', valorCentavos: 1, parcelas: 1, transacao: null }];
    expect(ESQUEMA_DA_VENDA.safeParse({ ...VENDA, pagamentos: doisPagamentos }).success).toBe(false);
    expect(ESQUEMA_DA_VENDA.safeParse({ ...VENDA, itens: [{ ...ITEM, custoUnitarioCentavos: 100 }] }).success).toBe(
      false,
    );
  });

  it('Vendas antigas (M012): versões e configurações desconhecidas ficam nulas', () => {
    const antiga = {
      ...VENDA,
      legado: true,
      appVersao: null,
      versaoMotor: 'checkout@1',
      contextoPreco: null,
      itens: [{ ...ITEM, produtoVersao: null }],
      ajustes: [{ ...VENDA.ajustes[0], tipo: 'MANUAL', refId: null, config: null, automatico: false }],
    };
    expect(ESQUEMA_DA_VENDA.safeParse(antiga).success).toBe(true);
  });

  it('VendasCustos: registro só da migração', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_CUSTO_DA_VENDA,
      {
        ...REGISTRO_NEUTRO,
        itens: [{ produtoId: 'p1', varianteId: 'p1', custoUnitarioCentavos: 2000 }],
        custoCentavos: 4000,
      },
      { custoCentavos: -1 },
    );
  });
});
