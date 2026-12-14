// Contrato dos esquemas v2 das regras de preço (F6-T01.b).
import { describe, it } from 'vitest';

import { conferirContratoDoEsquema, INSTANTE_NEUTRO, METADADOS_NEUTROS } from '../../../../tests/suporte/esquemas';
import { ESQUEMA_DA_REGRA, ESQUEMA_DA_VERSAO_DA_REGRA } from './esquemas';

const REGRA = {
  ...METADADOS_NEUTROS,
  nome: 'Feira',
  ativo: true,
  comissao: { modo: 'percentual', bp: 1000 },
  descontoPadrao: null,
  precosPorCategoriaCentavos: { c1: 3990 },
  precosPorColecaoCentavos: {},
  precosPorProdutoCentavos: {},
};

describe('esquemas v2 das regras de preço (contrato)', () => {
  it('RegrasPreco e as versões delas', () => {
    conferirContratoDoEsquema(ESQUEMA_DA_REGRA, REGRA, {
      comissao: { modo: 'percentual', valor: 10 },
      precosPorCategoriaCentavos: { c1: 39.9 },
    });
    conferirContratoDoEsquema(ESQUEMA_DA_VERSAO_DA_REGRA, { ...REGRA, vigenteDesde: INSTANTE_NEUTRO }, { ativo: 1 });
  });
});
