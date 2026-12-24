// A ordem e o padrão dos depósitos nas telas (F13-T03): os mesmos depósitos que o teste das listas no formato da
// tela usava (até a F13-T03) e os casos do depósito padrão da v1 (que saiu na F13-T07, sem uso no app).
import { describe, expect, it } from 'vitest';

import { depositoPadrao, depositosEmOrdem, type Deposito } from './deposito';

const deposito = (id: string, nome: string, padrao = false, excluido = false): Deposito => ({
  id,
  nome,
  descricao: '',
  padrao,
  excluido,
});

describe('depósitos das telas', () => {
  it('só os ativos, o padrão primeiro e depois por nome, sem diferenciar maiúsculas', () => {
    const lista = [
      deposito('d1', 'Feira'),
      { ...deposito('d2', 'Loja', true), descricao: 'Fundo' },
      deposito('d3', 'Antigo', false, true),
      deposito('d4', 'bazar'),
    ];
    expect(depositosEmOrdem(lista).map((d) => [d.id, d.padrao])).toEqual([
      ['d2', true],
      ['d4', false],
      ['d1', false],
    ]);
    expect(depositosEmOrdem(lista)[0]).toEqual({
      id: 'd2',
      nome: 'Loja',
      descricao: 'Fundo',
      padrao: true,
      excluido: false,
    });
    expect(depositosEmOrdem([deposito('b', 'B'), deposito('a', 'A', true)]).map((d) => d.id)).toEqual(['a', 'b']);
  });

  it('o padrão: o marcado, senão o primeiro, senão nenhum', () => {
    const lista = [deposito('a', 'A'), deposito('b', 'B'), deposito('c', 'C', true)];
    expect(depositoPadrao(lista)?.id).toBe('c');
    expect(depositoPadrao(lista.slice(0, 2))?.id).toBe('a');
    expect(depositoPadrao([])).toBeNull();
  });
});
