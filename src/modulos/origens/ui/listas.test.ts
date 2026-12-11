// As listas do modal de origens a partir do formato das telas antigas (F5-T07).
import { describe, expect, it } from 'vitest';

import { depositosDaTelaV1, emOrdemDeNome, origensDaTelaV1 } from './listas';

describe('listas do modal de origens', () => {
  it('lê nome e depósito das origens; depósito vazio ou ausente = padrão (null)', () => {
    expect(
      origensDaTelaV1([
        { id: 'a', nome: 'Feira', depositoId: 'd1' },
        { id: 'b', nome: 'Loja', depositoId: '' },
        { id: 'c', Nome: 'antigo' },
      ]),
    ).toEqual([
      { id: 'a', nome: 'Feira', depositoId: 'd1' },
      { id: 'b', nome: 'Loja', depositoId: null },
      { id: 'c', nome: '', depositoId: null },
    ]);
  });

  it('lê nome e a marca de padrão dos depósitos', () => {
    expect(
      depositosDaTelaV1([
        { id: 'd1', nome: 'Feira', padrao: true },
        { id: 'd2', nome: 7 },
      ]),
    ).toEqual([
      { id: 'd1', nome: 'Feira', padrao: true },
      { id: 'd2', nome: '', padrao: false },
    ]);
  });

  it('ordena A-Z sem diferenciar maiúsculas e acentos, sem mexer na lista recebida', () => {
    const lista = [{ nome: 'beta' }, { nome: 'Évora' }, { nome: 'Alfa' }, { nome: 'eta' }];
    expect(emOrdemDeNome(lista).map((o) => o.nome)).toEqual(['Alfa', 'beta', 'eta', 'Évora']);
    expect(lista[0]!.nome).toBe('beta');
  });
});
