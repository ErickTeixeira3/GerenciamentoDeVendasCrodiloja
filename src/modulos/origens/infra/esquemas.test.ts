// Contrato dos esquemas v2 das origens (F6-T01.b).
import { describe, it } from 'vitest';

import { conferirContratoDoEsquema, METADADOS_NEUTROS } from '../../../../tests/suporte/esquemas';
import { ESQUEMA_DA_EDICAO, ESQUEMA_DA_ORIGEM } from './esquemas';

describe('esquemas v2 das origens (contrato)', () => {
  it('Origens e Edicoes', () => {
    conferirContratoDoEsquema(
      ESQUEMA_DA_ORIGEM,
      { ...METADADOS_NEUTROS, nome: 'Feira', nomeBusca: 'feira', depositoId: null },
      { nome: '', depositoId: 3 },
    );
    conferirContratoDoEsquema(
      ESQUEMA_DA_EDICAO,
      {
        ...METADADOS_NEUTROS,
        origemId: 'o1',
        nome: 'Feira de dezembro',
        inicio: '2026-12-01',
        fim: '2026-12-03',
        situacao: 'planejada',
        observacoes: '',
      },
      { inicio: '2026-13-01', situacao: '' },
    );
  });
});
