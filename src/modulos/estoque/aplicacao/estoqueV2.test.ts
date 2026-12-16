// `aplicarDeltasDeEstoqueV2` (F6-T02.c), a função que a venda v2 usa: um incremento por depósito, somando os deltas.
import { describe, expect, it } from 'vitest';

import type { ContadoresV2, RegistrosV2 } from '@plataforma/aplicacao/documentosV2';
import type { Escritas, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { aplicarDeltasDeEstoqueV2, zerarEstoqueDoDepositoV2, type DependenciasDoEstoqueV2 } from './estoqueV2';

function gravador() {
  const chamadas: unknown[] = [];
  const estoques: ContadoresV2 = {
    incrementar: (_escritas, id, deltas, ultimaOperacao, extras) =>
      chamadas.push({ id, deltas, ultimaOperacao, extras }),
  };
  return { chamadas, estoques, escritas: {} as Escritas };
}

describe('aplicarDeltasDeEstoqueV2', () => {
  it('agrupa por depósito, soma a mesma variante, separa os lotes e pula a soma zero', () => {
    const { chamadas, estoques, escritas } = gravador();
    aplicarDeltasDeEstoqueV2(
      escritas,
      estoques,
      [
        { varianteId: 'p1', depositoId: 'd1', loteId: null, delta: -2 },
        { varianteId: 'p2', depositoId: 'd1', loteId: null, delta: -1 },
        { varianteId: 'p1', depositoId: 'd1', loteId: null, delta: -3 },
        { varianteId: 'p3', depositoId: 'd2', loteId: 'L1', delta: 4 },
        { varianteId: 'p4', depositoId: 'd3', loteId: null, delta: 2 },
        { varianteId: 'p4', depositoId: 'd3', loteId: null, delta: -2 },
        { varianteId: 'p5', depositoId: 'd2', loteId: 'L2', delta: 1 },
        { varianteId: 'p5', depositoId: 'd2', loteId: 'L2', delta: -1 },
      ],
      'Venda-v1-1',
    );
    expect(chamadas).toEqual([
      { id: 'd1', deltas: { porVariante: { p1: -5, p2: -1 } }, ultimaOperacao: 'Venda-v1-1', extras: undefined },
      {
        id: 'd2',
        deltas: { porVariante: { p3: 4 }, porLote: { p3: { L1: 4 } } },
        ultimaOperacao: 'Venda-v1-1',
        extras: undefined,
      },
    ]);
  });

  it('sem deltas não grava; delta não inteiro é erro de programação', () => {
    const { chamadas, estoques, escritas } = gravador();
    aplicarDeltasDeEstoqueV2(escritas, estoques, [], 'x');
    expect(chamadas).toEqual([]);
    expect(() =>
      aplicarDeltasDeEstoqueV2(
        escritas,
        estoques,
        [{ varianteId: 'p', depositoId: 'd', loteId: null, delta: 0.5 }],
        'x',
      ),
    ).toThrow(/não inteiro/);
  });
});

describe('zerarEstoqueDoDepositoV2', () => {
  function criarDeps(opcoes: { falharEnvio?: boolean; falharServidor?: boolean } = {}) {
    let seq = 0;
    const lotes: { incrementos: unknown[]; registros: unknown[] }[] = [];
    const deps: DependenciasDoEstoqueV2 = {
      unidadeDeTrabalho: {
        lote: () => {
          const loteAtual = { incrementos: [] as unknown[], registros: [] as unknown[] };
          lotes.push(loteAtual);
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
      relogio: { agora: () => new Date('2026-12-16T12:00:00Z') },
      geradorDeId: { novoId: () => `id-${++seq}` },
      lojaId: 'loja1',
      appVersao: '2.0.0',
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
    };
    return { deps, lotes };
  }

  it('ignora zeros, NaN e não numéricos; zera positivos e negativos em lotes de 10', async () => {
    const { deps, lotes } = criarDeps();
    expect(await zerarEstoqueDoDepositoV2(deps, 'd1', { p0: 0, pNaN: Number.NaN, pTxt: '5' })).toEqual(
      sucesso(undefined),
    );
    expect(lotes).toHaveLength(0);

    const saldos: Record<string, unknown> = { pNeg: -2, pZero: 0 };
    for (let i = 1; i <= 11; i++) saldos[`p${i}`] = i;

    expect(await zerarEstoqueDoDepositoV2(deps, 'd1', saldos)).toEqual(sucesso(undefined));
    expect(lotes).toHaveLength(2);
    const deltasDoLote = (indice: number) =>
      (lotes[indice]?.incrementos[0] as { deltas?: { porVariante: Record<string, number> } } | undefined)?.deltas
        ?.porVariante;
    expect(deltasDoLote(0)).toEqual({
      pNeg: 2,
      p1: -1,
      p2: -2,
      p3: -3,
      p4: -4,
      p5: -5,
      p6: -6,
      p7: -7,
      p8: -8,
      p9: -9,
    });
    expect(deltasDoLote(1)).toEqual({
      p10: -10,
      p11: -11,
    });
  });

  it('propaga falha de envio síncrona ou do servidor', async () => {
    const envio = criarDeps({ falharEnvio: true });
    expect(await zerarEstoqueDoDepositoV2(envio.deps, 'd1', { p1: 3 })).toMatchObject({
      ok: false,
      erro: { codigo: 'rede.indisponivel' },
    });

    const srv = criarDeps({ falharServidor: true });
    expect(await zerarEstoqueDoDepositoV2(srv.deps, 'd1', { p1: 3 })).toMatchObject({
      ok: false,
      erro: { codigo: 'rede.tempoEsgotado' },
    });
  });
});
