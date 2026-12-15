import { describe, expect, it } from 'vitest';

import { alteracoesEntre, alteracoesQueCabem, idDaAuditoria, LIMITE_DAS_ALTERACOES } from './auditoria';

describe('auditoria v2', () => {
  it('id `{Entidade}-{id}-{versao}`', () => {
    expect(idDaAuditoria('Venda', 'abc', 3)).toBe('Venda-abc-3');
  });

  it('alterações: só o que mudou, com antes e depois; ausente vale null', () => {
    expect(
      alteracoesEntre({ nome: 'A', preco: 10, tags: ['x'] }, { nome: 'B', preco: 10, tags: ['x'], novo: 1 }),
    ).toEqual({ nome: { antes: 'A', depois: 'B' }, novo: { antes: null, depois: 1 } });
    expect(alteracoesEntre({ m: { a: 1 } }, { m: { a: 1 } })).toEqual({});
  });

  it('alterações acima de 20 KB viram null', () => {
    const pequena = { nome: { antes: 'a', depois: 'b' } };
    expect(alteracoesQueCabem(pequena)).toBe(pequena);
    expect(alteracoesQueCabem({ texto: { antes: '', depois: 'x'.repeat(LIMITE_DAS_ALTERACOES) } })).toBeNull();
  });
});
