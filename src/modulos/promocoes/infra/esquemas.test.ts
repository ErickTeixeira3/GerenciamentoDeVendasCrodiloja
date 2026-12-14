// Contrato dos esquemas v2 das promoções (F6-T01.b).
import { describe, it } from 'vitest';

import { conferirContratoDoEsquema, INSTANTE_NEUTRO, METADADOS_NEUTROS } from '../../../../tests/suporte/esquemas';
import { ESQUEMA_DA_PROMOCAO, ESQUEMA_DA_VERSAO_DA_PROMOCAO } from './esquemas';

const PROMOCAO = {
  ...METADADOS_NEUTROS,
  nome: 'Combo',
  ativo: true,
  tipo: 'quantidade',
  tipoAlvo: 'categoria',
  alvoIds: ['c1'],
  quantidadeMinima: 3,
  modoAplicacao: 'lote',
  desconto: { modo: 'valor', centavos: 1000 },
  escopo: { lojaIds: null, origemIds: null },
  ordem: 0,
};

describe('esquemas v2 das promoções (contrato)', () => {
  it('Promocoes e as versões delas; sem o sentinela `todas`', () => {
    conferirContratoDoEsquema(ESQUEMA_DA_PROMOCAO, PROMOCAO, {
      quantidadeMinima: 0,
      escopo: { lojaIds: null, origemIds: 'todas' },
      desconto: null,
    });
    conferirContratoDoEsquema(ESQUEMA_DA_VERSAO_DA_PROMOCAO, { ...PROMOCAO, vigenteDesde: INSTANTE_NEUTRO }, {});
  });
});
