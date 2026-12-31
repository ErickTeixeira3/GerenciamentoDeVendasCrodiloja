// Exclusão de depósito retomável (F11-T07.a; AF-08, D-95, D-96): as operações que esvaziam o depósito, dentro do teto
// das regras, o depósito padrão depois da exclusão e o envio das operações anteriores ao último lote. Os casos de
// zeramento e de transferência vêm dos testes de `zerarEstoqueDoDepositoV2` e `transferirTodosDoDepositoV2` (R-0140,
// R-0148), que este módulo substitui.
import { describe, expect, it } from 'vitest';

import type { RegistrosV2 } from '@plataforma/aplicacao/documentosV2';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { TETO_DO_ESTOQUE_DELTA } from '@plataforma/infra/esquemas/plataforma';
import type { DependenciasDoEstoqueV2 } from './estoqueV2';
import {
  criarParticipantesDaExclusaoDoDeposito,
  ENTRADAS_POR_LOTE_DA_EXCLUSAO,
  enviarOperacoesDaExclusao,
  novoPadraoAoExcluir,
  planejarEsvaziamento,
  ULTIMO_DEPOSITO,
} from './exclusaoDoDeposito';

function criarDeps(opcoes: { falharEnvio?: boolean; falharServidor?: boolean } = {}) {
  let seq = 0;
  const lotes: { incrementos: unknown[]; registros: unknown[] }[] = [];
  const deps: DependenciasDoEstoqueV2 = {
    unidadeDeTrabalho: {
      lote: () => {
        lotes.push({ incrementos: [], registros: [] });
        return {
          gravar: () => undefined,
          criar: () => undefined,
          atualizar: () => undefined,
          excluir: () => undefined,
          enviar: () =>
            opcoes.falharEnvio
              ? falha(erroApp('rede.indisponivel'))
              : sucesso({
                  noServidor: Promise.resolve(
                    opcoes.falharServidor ? falha(erroApp('rede.tempoEsgotado')) : sucesso(undefined),
                  ),
                }),
        } as unknown as ReturnType<UnidadeDeTrabalho['lote']>;
      },
      emTransacao: () => {
        throw new Error('não usado');
      },
    },
    relogio: { agora: () => new Date('2026-12-21T12:00:00Z') },
    geradorDeId: { novoId: () => `id-${++seq}` },
    lojaId: 'loja1',
    appVersao: '2.0.1',
    estoques: {
      incrementar: (_e, id, deltas, ultimaOperacao) =>
        lotes[lotes.length - 1]?.incrementos.push({ id, deltas, ultimaOperacao }),
    },
    alvoDoEstoque: (depositoId) => ({ colecao: 'Estoques', id: depositoId }),
    movimentos: {
      registrar: (_e, dados, id) => {
        lotes[lotes.length - 1]?.registros.push({ tipo: 'mov', id, dados });
        return id ?? 'm1';
      },
    } satisfies RegistrosV2,
    auditoria: {
      registrar: (_e, dados, id) => {
        lotes[lotes.length - 1]?.registros.push({ tipo: 'aud', id, dados });
        return id ?? 'a1';
      },
    } satisfies RegistrosV2,
    depositoPadrao: async () => null,
    publicar: () => undefined,
  };
  return { deps, lotes };
}

const deltas = (op: { movimentos: readonly { varianteId: string; depositoId: string; delta: number }[] } | undefined) =>
  op?.movimentos.map((m) => `${m.depositoId}:${m.varianteId}:${m.delta}`);

describe('planejarEsvaziamento', () => {
  it('as entradas por operação são o teto das regras (F11-T02)', () => {
    expect(ENTRADAS_POR_LOTE_DA_EXCLUSAO).toBe(TETO_DO_ESTOQUE_DELTA);
  });

  it('ignora zeros, NaN e não numéricos; sem destino, zera positivos e negativos em operações de até 15', () => {
    expect(planejarEsvaziamento('d1', null, { p0: 0, pNaN: Number.NaN, pTxt: '5', pInf: Infinity })).toEqual([]);
    const saldos: Record<string, unknown> = { pNeg: -2, pZero: 0, pMeio: 1.4 };
    for (let i = 1; i <= 16; i++) saldos[`p${i}`] = i;
    const ops = planejarEsvaziamento('d1', null, saldos);
    expect(ops.map((o) => [o.acao, o.movimentos.length, o.resumo])).toEqual([
      ['ajustar', 15, 'Zeramento de estoque ao excluir depósito: 15 produto(s)'],
      ['ajustar', 3, 'Zeramento de estoque ao excluir depósito: 3 produto(s)'],
    ]);
    expect(deltas(ops[0])?.slice(0, 3)).toEqual(['d1:pNeg:2', 'd1:pMeio:-1', 'd1:p1:-1']);
    expect(deltas(ops[1])).toEqual(['d1:p14:-14', 'd1:p15:-15', 'd1:p16:-16']);
    expect(ops[0]?.movimentos[0]).toEqual({
      produtoId: 'pNeg',
      varianteId: 'pNeg',
      depositoId: 'd1',
      delta: 2,
      tipo: 'AJUSTE',
      motivo: 'Exclusão de depósito',
    });
  });

  it('com destino, transfere os positivos (7 por operação, 14 entradas) e zera os negativos depois', () => {
    const saldos: Record<string, unknown> = { pNeg: -2 };
    for (let i = 1; i <= 8; i++) saldos[`p${i}`] = i;
    const ops = planejarEsvaziamento('d1', 'd2', saldos);
    expect(ops.map((o) => [o.acao, o.movimentos.length])).toEqual([
      ['transferir', 14],
      ['transferir', 2],
      ['ajustar', 1],
    ]);
    expect(deltas(ops[1])).toEqual(['d1:p8:-8', 'd2:p8:8']);
    expect(ops[1]?.movimentos.map((m) => [m.tipo, m.motivo])).toEqual([
      ['TRANSFERENCIA_SAIDA', 'Transferência ao excluir depósito'],
      ['TRANSFERENCIA_ENTRADA', 'Transferência ao excluir depósito'],
    ]);
    expect(ops[1]?.resumo).toBe('Transferência entre depósitos: 1 produto(s)');
    expect(deltas(ops[2])).toEqual(['d1:pNeg:2']);
  });
});

describe('novoPadraoAoExcluir (D-96)', () => {
  const outros = [
    { id: 'dz', nome: 'Zona' },
    { id: 'db', nome: 'Ála' },
    { id: 'da', nome: 'ala' },
  ];

  it('o excluído não é o padrão: o padrão fica', () => {
    expect(novoPadraoAoExcluir('d1', 'd9', null, [])).toEqual(sucesso(undefined));
    expect(novoPadraoAoExcluir('d1', null, 'd2', [])).toEqual(sucesso(undefined));
  });

  it('o padrão vai para o destino da transferência, senão para o primeiro outro ativo em ordem alfabética', () => {
    expect(novoPadraoAoExcluir('d1', 'd1', 'd2', outros)).toEqual(sucesso('d2'));
    expect(novoPadraoAoExcluir('d1', 'd1', null, outros)).toEqual(sucesso('da'));
  });

  it('sem outro depósito ativo, a exclusão do padrão é recusada', () => {
    expect(novoPadraoAoExcluir('d1', 'd1', null, [])).toMatchObject({
      ok: false,
      erro: { codigo: ULTIMO_DEPOSITO, detalhes: { depositoId: 'd1' } },
    });
  });
});

describe('enviarOperacoesDaExclusao', () => {
  it('uma operação por lote, com a auditoria Reposicao e os incrementos dela', async () => {
    const { deps, lotes } = criarDeps();
    expect(await enviarOperacoesDaExclusao(deps, [])).toEqual(sucesso(undefined));
    expect(lotes).toHaveLength(0);
    const ops = planejarEsvaziamento('d1', 'd2', { p1: 4, pNeg: -2 });
    expect(await enviarOperacoesDaExclusao(deps, ops)).toEqual(sucesso(undefined));
    expect(lotes.map((l) => l.incrementos)).toEqual([
      [
        { id: 'd1', deltas: { porVariante: { p1: -4 } }, ultimaOperacao: 'Reposicao-id-1-1' },
        { id: 'd2', deltas: { porVariante: { p1: 4 } }, ultimaOperacao: 'Reposicao-id-1-1' },
      ],
      [{ id: 'd1', deltas: { porVariante: { pNeg: 2 } }, ultimaOperacao: 'Reposicao-id-2-1' }],
    ]);
    expect(lotes[1]?.registros.at(-1)).toMatchObject({
      tipo: 'aud',
      id: 'Reposicao-id-2-1',
      dados: { entidade: 'Reposicao', acao: 'ajustar', estoqueDelta: [{ depositoId: 'd1', delta: 2 }] },
    });
  });

  it('propaga falha de envio síncrona ou do servidor', async () => {
    const ops = planejarEsvaziamento('d1', null, { p1: 3 });
    expect(await enviarOperacoesDaExclusao(criarDeps({ falharEnvio: true }).deps, ops)).toMatchObject({
      ok: false,
      erro: { codigo: 'rede.indisponivel' },
    });
    expect(await enviarOperacoesDaExclusao(criarDeps({ falharServidor: true }).deps, ops)).toMatchObject({
      ok: false,
      erro: { codigo: 'rede.tempoEsgotado' },
    });
  });

  it('o ponto de extensão dos participantes tem nome próprio', () => {
    expect(criarParticipantesDaExclusaoDoDeposito().nome).toBe('estoque.participantesDaExclusaoDoDeposito');
  });
});
