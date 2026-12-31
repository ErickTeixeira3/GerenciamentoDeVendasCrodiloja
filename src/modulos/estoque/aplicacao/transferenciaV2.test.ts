// Testes unitários de transferência entre depósitos v2 (F7-T07; A3).
import { describe, expect, it } from 'vitest';

import type { ContadoresV2, RegistrosV2 } from '@plataforma/aplicacao/documentosV2';
import type { UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import type { DependenciasDoEstoqueV2 } from './estoqueV2';
import { DEPOSITOS_IGUAIS, transferirEstoqueV2 } from './transferenciaV2';

function criarDeps(opcoes: { falharEnvio?: boolean; falharServidor?: boolean } = {}) {
  let seq = 0;
  const lotes: { incrementos: unknown[]; registros: unknown[] }[] = [];
  const eventos: EventoDeDominio[] = [];
  const deps: DependenciasDoEstoqueV2 = {
    unidadeDeTrabalho: {
      lote: () => {
        const atual = { incrementos: [] as unknown[], registros: [] as unknown[] };
        lotes.push(atual);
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
    } satisfies ContadoresV2,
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
    publicar: (evento) => eventos.push(evento),
  };
  return { deps, lotes, eventos };
}

describe('transferirEstoqueV2 (F7-T07)', () => {
  it('recusa depósitos iguais/vazios e quantidade inválida ou negativa; ignora item zero', async () => {
    const { deps, lotes } = criarDeps();
    expect(
      await transferirEstoqueV2(deps, { origemId: 'd1', destinoId: 'd1', itens: [{ produtoId: 'p1', quantidade: 1 }] }),
    ).toMatchObject({ ok: false, erro: { codigo: DEPOSITOS_IGUAIS } });
    expect(
      await transferirEstoqueV2(deps, {
        origemId: 'd1',
        destinoId: 'd2',
        itens: [{ produtoId: 'p1', quantidade: 1.5 }],
      }),
    ).toMatchObject({ ok: false, erro: { codigo: 'estoque.quantidadeInvalida' } });
    expect(
      await transferirEstoqueV2(deps, { origemId: 'd1', destinoId: 'd2', itens: [{ produtoId: 'p1', quantidade: 0 }] }),
    ).toEqual(sucesso(undefined));
    expect(lotes).toHaveLength(0);
  });

  it('divide acima de 5 itens em múltiplos lotes de até 10 deltas e grava pares saída/entrada', async () => {
    const { deps, lotes, eventos } = criarDeps();
    const itens = Array.from({ length: 6 }, (_, i) => ({ produtoId: `p${i + 1}`, quantidade: i + 1 }));
    expect(await transferirEstoqueV2(deps, { origemId: 'd1', destinoId: 'd2', itens, motivo: 'Feira' })).toEqual(
      sucesso(undefined),
    );
    expect(lotes).toHaveLength(2);
    expect(lotes[0]?.incrementos).toEqual([
      {
        id: 'd1',
        deltas: { porVariante: { p1: -1, p2: -2, p3: -3, p4: -4, p5: -5 } },
        ultimaOperacao: 'Reposicao-id-1-1',
      },
      { id: 'd2', deltas: { porVariante: { p1: 1, p2: 2, p3: 3, p4: 4, p5: 5 } }, ultimaOperacao: 'Reposicao-id-1-1' },
    ]);
    expect(lotes[1]?.incrementos).toEqual([
      { id: 'd1', deltas: { porVariante: { p6: -6 } }, ultimaOperacao: 'Reposicao-id-2-1' },
      { id: 'd2', deltas: { porVariante: { p6: 6 } }, ultimaOperacao: 'Reposicao-id-2-1' },
    ]);
    // Cada operação gravada publica o evento dela (D-69, AF-76).
    expect(eventos.map((e) => [e.tipo, e.agregadoId])).toEqual([
      ['EstoqueAjustado', 'id-1'],
      ['EstoqueAjustado', 'id-2'],
    ]);
    expect(eventos[1]?.dados).toMatchObject({ acao: 'transferir', lojaId: 'loja1' });
  });
});
