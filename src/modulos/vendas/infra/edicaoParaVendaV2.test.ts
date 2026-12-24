// Conversão da edição v2 da tela para `VendaV2` (F11-T04, AF-05): a observação até o limite do esquema e o
// `contextoPreco` que acompanha a troca de origem. Desde a F13-T06 (AF-25), a tela manda a `EdicaoDaVendaV2`.
import { describe, expect, it } from 'vitest';

import { centavos } from '@plataforma/dominio/dinheiro';
import { RESTO_DA_VENDA_V2 } from '../../../../tests/suporte/vendaV2';
import type { EdicaoDaVendaV2 } from '../aplicacao/vendasV2';
import type { VendaV2 } from '../dominio/vendaV2';
import { edicaoV2ParaVendaV2 } from './edicaoParaVendaV2';

const ATUAL: VendaV2 = {
  ...RESTO_DA_VENDA_V2,
  status: 'ativa',
  registradaEm: new Date('2026-12-01T12:00:00Z'),
  vendedorUid: 'u1',
  origemId: 'o1',
  edicaoId: null,
  depositoId: 'd1',
  contextoPreco: { regra: { id: 'o1', versao: 2 }, promocoes: [{ id: 'pr1', versao: 1 }], pagamentos: { versao: 4 } },
  pagamentos: [{ forma: 'pix', valorCentavos: 1000, parcelas: 1, transacao: null }],
  itens: [],
  subtotalCentavos: 1000,
  descontoCentavos: 0,
  totalCentavos: 1000,
  taxaCentavos: 0,
  comissaoCentavos: 0,
  itensQtd: 1,
  estoqueAplicado: [],
};

/** A edição que só muda o que o teste escreve: o cálculo é o da venda gravada. */
const edicao = (mudar: Partial<EdicaoDaVendaV2> = {}): EdicaoDaVendaV2 => ({
  versaoEsperada: null,
  origemId: 'o1',
  origemNome: '',
  origemAlterada: false,
  formaPagamento: 'pix',
  observacoes: '',
  descontosDesligados: [],
  calculo: {
    itens: [],
    ajustes: [],
    comissoes: [],
    subtotalCentavos: centavos(1000),
    descontoCentavos: centavos(0),
    totalCentavos: centavos(1000),
    taxaCentavos: centavos(0),
    comissaoCentavos: centavos(0),
    liquidoCentavos: centavos(1000),
  },
  ...mudar,
});

const DESTINO_O1 = { origemId: 'o1', origemNome: 'Feira', depositoId: 'd1', depositoNome: 'Loja' };
const DESTINO_O2 = { origemId: 'o2', origemNome: 'Loja B', depositoId: 'd2', depositoNome: 'Depósito B' };

describe('edicaoV2ParaVendaV2 (F11-T04, AF-05)', () => {
  it('guarda a observação inteira até os 2.000 caracteres do esquema', () => {
    const longa = 'a'.repeat(1500);
    expect(edicaoV2ParaVendaV2(ATUAL, edicao({ observacoes: longa }), DESTINO_O1).observacoes).toBe(longa);
    expect(edicaoV2ParaVendaV2(ATUAL, edicao({ observacoes: 'b'.repeat(2500) }), DESTINO_O1).observacoes).toHaveLength(
      2000,
    );
  });

  it('o contexto enviado pela tela vale; sem ele, a mesma origem mantém o gravado', () => {
    const enviado = {
      regra: { id: 'o2', versao: 7 },
      promocoes: [{ id: 'pr1', versao: 1 }],
      pagamentos: { versao: 4 },
    };
    expect(edicaoV2ParaVendaV2(ATUAL, edicao({ contextoPreco: enviado }), DESTINO_O2).contextoPreco).toEqual(enviado);
    expect(edicaoV2ParaVendaV2(ATUAL, edicao(), DESTINO_O1).contextoPreco).toEqual(ATUAL.contextoPreco);
  });

  it('a origem trocou sem contexto novo: a regra da origem antiga sai, o resto fica', () => {
    expect(edicaoV2ParaVendaV2(ATUAL, edicao(), DESTINO_O2).contextoPreco).toEqual({
      regra: null,
      promocoes: [{ id: 'pr1', versao: 1 }],
      pagamentos: { versao: 4 },
    });
    // Venda antiga, sem contexto gravado: continua sem.
    expect(edicaoV2ParaVendaV2({ ...ATUAL, contextoPreco: null }, edicao(), DESTINO_O2).contextoPreco).toBeNull();
  });
});
