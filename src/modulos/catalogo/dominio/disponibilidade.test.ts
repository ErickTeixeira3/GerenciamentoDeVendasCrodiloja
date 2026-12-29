// Em que lojas o produto aparece (F14-T06; AF-32, D-101): `null` = todas as lojas.
import { describe, expect, it } from 'vitest';

import { disponivelNaLoja, lojasDoProduto } from './disponibilidade';

describe('disponibilidade do produto nas lojas', () => {
  it('null está em todas; a lista, só nas citadas; a lista vazia, em nenhuma', () => {
    expect(disponivelNaLoja(null, 'l1')).toBe(true);
    expect(disponivelNaLoja(['l1', 'l2'], 'l1')).toBe(true);
    expect(disponivelNaLoja(['l2'], 'l1')).toBe(false);
    expect(disponivelNaLoja([], 'l1')).toBe(false);
  });

  it('lê o valor gravado: a lista de ids, e o que não é lista vale como todas', () => {
    expect(lojasDoProduto(['l1', 3, 'l2'])).toEqual(['l1', 'l2']);
    expect(lojasDoProduto([])).toEqual([]);
    expect(lojasDoProduto(null)).toBeNull();
    expect(lojasDoProduto(undefined)).toBeNull();
    expect(lojasDoProduto('l1')).toBeNull();
  });
});
