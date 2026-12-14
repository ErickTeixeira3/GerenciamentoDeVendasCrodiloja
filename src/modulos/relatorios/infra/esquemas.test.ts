// Contrato do esquema v2 dos resumos do dia (F6-T01.b; D-68, M11).
import { describe, it } from 'vitest';

import { CONTADOR_NEUTRO, conferirContratoDoEsquema } from '../../../../tests/suporte/esquemas';
import { ESQUEMA_DO_RESUMO } from './esquemas';

const FATIA = { vendas: 1, itensQtd: 2, totalCentavos: 7000, subtotalTabelaCentavos: 10000 };
const VAZIA = { vendas: 0, itensQtd: 0, totalCentavos: 0, subtotalTabelaCentavos: 0 };

describe('esquema v2 dos resumos (contrato)', () => {
  it('Resumos/{dia}: totais e fatias; sem custo', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DO_RESUMO,
      {
        ...CONTADOR_NEUTRO,
        vendas: 1,
        canceladas: 0,
        itensQtd: 2,
        subtotalCentavos: 8000,
        subtotalTabelaCentavos: 10000,
        descontoCentavos: 1000,
        totalCentavos: 7000,
        taxaCentavos: 0,
        comissaoCentavos: 700,
        porOrigem: { o1: FATIA },
        porEdicao: {},
        porPagamento: { pix: FATIA },
        porCategoria: { c1: FATIA },
        porColecao: {},
        porVendedor: { 'uid-1': FATIA },
        semCategoria: VAZIA,
        semColecao: FATIA,
      },
      { vendas: -1, porOrigem: { o1: { ...FATIA, custoCentavos: 1 } }, semColecao: null },
    );
  });
});
