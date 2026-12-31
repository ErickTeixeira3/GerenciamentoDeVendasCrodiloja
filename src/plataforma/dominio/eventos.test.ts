import { describe, expect, it } from 'vitest';

import { definirEvento } from './eventos';

describe('definirEvento', () => {
  it('cria eventos congelados, com o resumo da auditoria calculado dos dados', () => {
    const coisaFeita = definirEvento<'CoisaFeita', { n: number }>({
      tipo: 'CoisaFeita',
      versao: 1,
      dono: 'teste',
      resumo: (d) => `n=${d.n}`,
    });
    const evento = coisaFeita.criar('c1', { n: 2 });
    expect(evento).toEqual({ tipo: 'CoisaFeita', versao: 1, agregadoId: 'c1', dados: { n: 2 }, resumo: 'n=2' });
    expect(Object.isFrozen(evento)).toBe(true);
    expect(Object.isFrozen(coisaFeita)).toBe(true);
  });
});
