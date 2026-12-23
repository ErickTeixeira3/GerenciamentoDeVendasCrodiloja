// As origens em ordem (F13-T04): a mesma lista que o conversor da tela (`origensParaTelaV1`) dava ao topo, ao modal
// e às telas de preços: só as não excluídas, em A-Z, com o depósito (`null` = o padrão).
import { describe, expect, it } from 'vitest';

import { origensEmOrdem, type Origem } from './origem';

const origem = (id: string, nome: string, depositoId: string | null = null, excluido = false): Origem => ({
  id,
  nome,
  depositoId,
  excluido,
});

describe('origens em ordem', () => {
  it('só as não excluídas, em A-Z sem caixa nem acento, com o depósito; sem mexer na lista recebida', () => {
    const lista = [
      origem('z', 'Zeta'),
      origem('a', 'alfa', 'd2'),
      origem('x', 'Antiga', null, true),
      origem('e', 'Évora'),
    ];
    expect(origensEmOrdem(lista)).toEqual([origem('a', 'alfa', 'd2'), origem('e', 'Évora'), origem('z', 'Zeta')]);
    expect(lista.map((o) => o.id)).toEqual(['z', 'a', 'x', 'e']);
  });
});
