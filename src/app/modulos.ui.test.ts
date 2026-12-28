// As partes de interface do app contra as de dados (F14-T02.c; D-59, D-72). A conferência fica no teste, e não na
// montagem: as listas são fixas, e importar as partes de dados no `modulos.ui.ts` as levaria ao bloco da abertura (D-79).
import { describe, expect, it } from 'vitest';

import { conferirPartesDeUi } from '@plataforma/registros/modulo';

import { MODULOS_DE_DADOS } from './modulos';
import { MODULOS_DE_UI } from './modulos.ui';

describe('partes de interface do app (F14-T02.c)', () => {
  it('cada uma tem a parte de dados do mesmo id, com o mesmo recurso do plano', () => {
    expect(conferirPartesDeUi(MODULOS_DE_DADOS, MODULOS_DE_UI)).toEqual([]);
  });
});
