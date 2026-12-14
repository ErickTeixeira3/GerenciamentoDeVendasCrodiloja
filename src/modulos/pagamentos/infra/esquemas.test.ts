// Contrato dos esquemas v2 das formas de pagamento (F6-T01.b).
import { describe, it } from 'vitest';

import { conferirContratoDoEsquema, INSTANTE_NEUTRO, METADADOS_NEUTROS } from '../../../../tests/suporte/esquemas';
import { ESQUEMA_DA_VERSAO_DAS_FORMAS, ESQUEMA_DAS_FORMAS } from './esquemas';

const FORMAS = {
  ...METADADOS_NEUTROS,
  metodos: {
    pix: {
      habilitado: true,
      taxa: { ativo: false, modo: 'percentual', bp: 0 },
      desconto: { ativo: true, modo: 'valor', centavos: 500 },
    },
  },
};

describe('esquemas v2 das formas de pagamento (contrato)', () => {
  it('Configuracoes/formasPagamento e as versões dela; fim do formato antigo (M5)', () => {
    conferirContratoDoEsquema(ESQUEMA_DAS_FORMAS, FORMAS, {
      metodos: { pix: { habilitado: true, taxa: { ativo: true, tipo: 'perc', valor: '1,5' }, desconto: null } },
    });
    conferirContratoDoEsquema(ESQUEMA_DA_VERSAO_DAS_FORMAS, { ...FORMAS, vigenteDesde: INSTANTE_NEUTRO }, {});
  });
});
