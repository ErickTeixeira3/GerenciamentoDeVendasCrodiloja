import { describe, expect, it } from 'vitest';

import { conferirContratoDeRelatorios, criarRegistroDeRelatorios, RELATORIOS_PADRAO } from './registroDeRelatorios';

describe('registroDeRelatorios (F9-T02, E-14)', () => {
  it('registra os relatórios padrão e passa no contrato', () => {
    const reg = criarRegistroDeRelatorios().congelar();
    expect(reg.chaves()).toEqual(RELATORIOS_PADRAO.map((r) => r.id));
    expect(conferirContratoDeRelatorios(reg)).toEqual([]);
  });

  it('aponta violações de contrato em entradas inválidas', () => {
    const reg = criarRegistroDeRelatorios([]);
    reg.registrar('a', {
      id: 'b',
      titulo: ' ',
      escopo: 'loja',
      permissao: '',
      fonte: 'resumos',
    });
    expect(conferirContratoDeRelatorios(reg)).toEqual([
      'a: id "b" difere da chave',
      'a: título vazio',
      'a: permissão vazia',
    ]);
  });
});
