// Contrato dos esquemas v2 do estoque (F6-T01.b).
import { describe, expect, it } from 'vitest';

import {
  CONTADOR_NEUTRO,
  conferirContratoDoEsquema,
  INSTANTE_NEUTRO,
  METADADOS_NEUTROS,
  REGISTRO_NEUTRO,
} from '../../../../tests/suporte/esquemas';
import {
  ESQUEMA_DA_CONFIG_DO_ESTOQUE,
  ESQUEMA_DO_DEPOSITO,
  ESQUEMA_DO_ESTOQUE,
  ESQUEMA_DO_LOTE,
  ESQUEMA_DO_MOVIMENTO,
} from './esquemas';

const MOVIMENTO = {
  ...REGISTRO_NEUTRO,
  produtoId: 'p1',
  varianteId: 'p1',
  depositoId: 'd1',
  loteId: null,
  lojaId: 'principal',
  delta: -2,
  tipo: 'AJUSTE',
  motivo: '',
  refId: null,
  registradoEm: INSTANTE_NEUTRO,
};

describe('esquemas v2 do estoque (contrato)', () => {
  it('Depositos e Configuracoes/estoque', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_DEPOSITO,
      { ...METADADOS_NEUTROS, nome: 'Loja', descricao: '', lojaIds: ['principal'] },
      { lojaIds: 'principal' },
    );
    conferirContratoDoEsquema(
      ESQUEMA_DA_CONFIG_DO_ESTOQUE,
      { ...METADADOS_NEUTROS, depositoPadraoId: 'd1' },
      { depositoPadraoId: 1 },
    );
  });

  it('Estoques: saldo inteiro (D-33), também negativo', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_ESTOQUE,
      { ...CONTADOR_NEUTRO, porVariante: { p1: 3, p2: -1 }, porLote: {}, lojaIds: ['principal'] },
      { porVariante: { p1: 2.5 }, porLote: { p1: { l1: 'x' } }, ultimaOperacao: '' },
    );
  });

  it('MovimentosEstoque: delta diferente de zero', () => {
    conferirContratoDoEsquema(ESQUEMA_DO_MOVIMENTO, MOVIMENTO, { delta: 0, tipo: '', registradoEm: '2026-12-14' });
    expect(ESQUEMA_DO_MOVIMENTO.safeParse({ ...MOVIMENTO, tipo: 'TIPO_FUTURO' }).success).toBe(true);
  });

  it('Lotes', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_LOTE,
      {
        ...METADADOS_NEUTROS,
        produtoId: 'p1',
        varianteId: 'p1',
        codigo: 'L1',
        validade: '2027-01-31',
        fabricacao: null,
        fornecedorId: null,
        custoUnitarioCentavos: null,
      },
      { validade: '31/01/2027' },
    );
  });
});
