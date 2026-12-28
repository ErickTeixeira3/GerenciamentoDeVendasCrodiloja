// Contador de uso v2 (F6-T02.a, R-0140): recurso mensal, recursos de `Uso/atual`, extras atômicos e rejeição de chave inválida.
import { describe, expect, it } from 'vitest';

import type { ContadoresV2 } from '../aplicacao/documentosV2';
import type { Escritas } from '../aplicacao/unidadeDeTrabalho';
import { criarContadorDeUsoV2 } from './contadorDeUso';

function gravador() {
  const chamadas: unknown[] = [];
  const alvo = (nome: string): ContadoresV2 => ({
    incrementar: (_escritas, id, deltas, ultimaOperacao) => chamadas.push({ alvo: nome, id, deltas, ultimaOperacao }),
  });
  return {
    chamadas,
    escritas: {} as Escritas,
    contador: criarContadorDeUsoV2({
      usoAtual: alvo('atual'),
      usoDoMes: alvo('mes'),
      fusoHorario: 'America/Sao_Paulo',
    }),
  };
}

describe('criarContadorDeUsoV2', () => {
  it('encaminha vendasMes para o mês no fuso e demais recursos (com extras) para Uso/atual', () => {
    const { chamadas, escritas, contador } = gravador();
    const em = new Date('2026-12-16T12:00:00Z');
    contador.contar(escritas, { recurso: 'vendasMes', quantidade: 1, em, operacao: 'Venda-1' });
    contador.contar(escritas, { recurso: 'produtos', quantidade: 1, em, operacao: 'Produto-p1-1' });
    contador.contar(escritas, {
      recurso: 'fotos',
      quantidade: -1,
      em,
      operacao: 'FotoProduto-p1-2',
      extras: { produtos: -1 },
    });

    expect(chamadas).toEqual([
      { alvo: 'mes', id: '2026-12', deltas: { vendas: 1 }, ultimaOperacao: 'Venda-1' },
      { alvo: 'atual', id: undefined, deltas: { produtos: 1 }, ultimaOperacao: 'Produto-p1-1' },
      { alvo: 'atual', id: undefined, deltas: { fotos: -1, produtos: -1 }, ultimaOperacao: 'FotoProduto-p1-2' },
    ]);
  });

  it('rejeita recurso desconhecido e extra inválido ou vendasMes em Uso/atual', () => {
    const { escritas, contador } = gravador();
    const em = new Date('2026-12-16T12:00:00Z');
    expect(() =>
      contador.contar(escritas, { recurso: 'desconhecido' as 'produtos', quantidade: 1, em, operacao: 'X' }),
    ).toThrow(/recurso sem limite/);
    expect(() =>
      contador.contar(escritas, {
        recurso: 'fotos',
        quantidade: 1,
        em,
        operacao: 'X',
        extras: { vendasMes: 1 },
      }),
    ).toThrow(/recurso extra inválido/);
    expect(() =>
      contador.contar(escritas, {
        recurso: 'fotos',
        quantidade: 1,
        em,
        operacao: 'X',
        extras: { inexistente: 1 },
      }),
    ).toThrow(/recurso extra inválido/);
  });
});

describe('contador da empresa, sem o fuso de uma loja (F14-T02, AF-48)', () => {
  it('conta os cadastros em Uso/atual e recusa as vendas do mês, que só contam no fuso da loja', () => {
    const chamadas: unknown[] = [];
    const alvo = (nome: string): ContadoresV2 => ({
      incrementar: (_escritas, id, deltas) => chamadas.push({ alvo: nome, id, deltas }),
    });
    const contador = criarContadorDeUsoV2({ usoAtual: alvo('atual'), usoDoMes: alvo('mes') });
    const em = new Date('2026-12-28T12:00:00Z');
    contador.contar({} as Escritas, { recurso: 'membros', quantidade: 1, em, operacao: 'Membro-u1-1' });
    expect(chamadas).toEqual([{ alvo: 'atual', id: undefined, deltas: { membros: 1 } }]);
    expect(() =>
      contador.contar({} as Escritas, { recurso: 'vendasMes', quantidade: 1, em, operacao: 'Venda-1' }),
    ).toThrow('Uso: as vendas do mês só contam com o fuso da loja');
  });
});
