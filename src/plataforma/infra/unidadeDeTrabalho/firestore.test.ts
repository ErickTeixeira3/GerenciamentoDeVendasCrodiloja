// O adaptador Firestore com o SDK simulado: confere a tradução das intenções para lote, transação e valores
// especiais. O comportamento real (cache offline, concorrência) é testado no emulador (F3-T06).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => {
  const chamadas: unknown[][] = [];
  const lote = {
    set: vi.fn<(...a: unknown[]) => number>((...a) => chamadas.push(['set', ...a])),
    update: vi.fn<(...a: unknown[]) => number>((...a) => chamadas.push(['update', ...a])),
    commit: vi.fn<() => Promise<void>>(async () => Promise.resolve()),
  };
  const docs = new Map<string, Record<string, unknown>>();
  const tx = {
    get: vi.fn<(ref: { caminho: string }) => Promise<{ exists: () => boolean; data: () => unknown }>>(async (ref) =>
      Promise.resolve({ exists: () => docs.has(ref.caminho), data: () => docs.get(ref.caminho) }),
    ),
    set: vi.fn<(...a: unknown[]) => number>((...a) => chamadas.push(['tx.set', ...a])),
    update: vi.fn<(...a: unknown[]) => number>((...a) => chamadas.push(['tx.update', ...a])),
  };
  return { chamadas, lote, tx, docs };
});

vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, caminho: string) => ({ caminho }),
  writeBatch: () => sdk.lote,
  runTransaction: async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) => fn(sdk.tx),
  serverTimestamp: () => 'HORA',
  increment: (n: number) => `INC(${n})`,
  arrayUnion: (...itens: unknown[]) => ({ uniao: itens }),
}));

import { erroApp, falha, sucesso } from '../../dominio/erros';
import { horaDoServidor, referenciaA, unirAoArray } from '../../aplicacao/unidadeDeTrabalho';
import { criarRegistroDeColecoes, declararColecao } from '../../registros/colecoes';
import { criarCaminhos } from '../../tenancy/caminhos';
import { criarUnidadeDeTrabalhoFirestore, paraFirestore } from './firestore';

const CONTEXTO = { empresaId: 'crodiloja', lojaId: 'principal' };
const colecoes = criarRegistroDeColecoes([
  declararColecao('empresa', 'Produtos', { dono: 'catalogo' }),
  declararColecao('loja', 'Vendas', { dono: 'vendas' }),
]);
const uow = criarUnidadeDeTrabalhoFirestore(
  {} as never,
  criarCaminhos({ tipo: 'raiz', contextoDaRaiz: CONTEXTO }, CONTEXTO, colecoes),
);

beforeEach(() => {
  sdk.chamadas.length = 0;
  sdk.docs.clear();
  sdk.lote.commit.mockImplementation(async () => Promise.resolve());
});

describe('adaptador Firestore', () => {
  it('converte valores especiais em qualquer profundidade e mantém o resto', () => {
    const data = new Date(1);
    expect(
      paraFirestore(
        {
          a: horaDoServidor(),
          b: [{ c: unirAoArray({ d: horaDoServidor() }) }],
          e: data,
          f: null,
          r: referenciaA({ colecao: 'x', id: 'k' }),
        },
        (alvo) => ({ ref: alvo.id }) as never,
      ),
    ).toEqual({ a: 'HORA', b: [{ c: { uniao: [{ d: 'HORA' }] } }], e: data, f: null, r: { ref: 'k' } });
  });

  it('monta o lote com set, set com merge e update, e devolve a confirmação do servidor', async () => {
    const lote = uow.lote();
    lote.criar({ colecao: 'loja/Vendas', id: 'v1' }, { total: 1 });
    lote.mesclar({ colecao: 'loja/Vendas', id: 'v2' }, { x: 1 });
    lote.incrementar({ colecao: 'empresa/Produtos', id: 'p1' }, { estoque: -2 }, { em: horaDoServidor() });
    const envio = lote.enviar();
    expect(sdk.chamadas).toEqual([
      ['set', { caminho: 'Vendas/v1' }, { total: 1 }],
      ['set', { caminho: 'Vendas/v2' }, { x: 1 }, { merge: true }],
      ['update', { caminho: 'Produtos/p1' }, { em: 'HORA', estoque: 'INC(-2)' }],
    ]);
    expect(envio.ok && (await envio.valor.noServidor)).toEqual(sucesso(undefined));
  });

  it('traduz a recusa do servidor e o erro ao montar o lote', async () => {
    sdk.lote.commit.mockRejectedValueOnce({ code: 'permission-denied' });
    const lote = uow.lote();
    lote.criar({ colecao: 'loja/Vendas', id: 'v1' }, {});
    const envio = lote.enviar();
    expect(envio.ok && (await envio.valor.noServidor)).toMatchObject({
      ok: false,
      erro: { codigo: 'acesso.negado' },
    });

    sdk.lote.set.mockImplementationOnce(() => {
      throw erroApp('dados.invalidos');
    });
    const invalido = uow.lote();
    invalido.criar({ colecao: 'loja/Vendas', id: 'v1' }, {});
    expect(invalido.enviar()).toEqual(falha(erroApp('dados.invalidos')));
  });

  it('lote vazio não chama o SDK; lote grande demais é recusado antes', () => {
    expect(uow.lote().enviar().ok).toBe(true);
    const grande = uow.lote();
    for (let i = 0; i < 501; i++) grande.criar({ colecao: 'loja/Vendas', id: `v${i}` }, {});
    expect(grande.enviar()).toMatchObject({ ok: false, erro: { codigo: 'lote.grandeDemais' } });
    expect(sdk.chamadas).toEqual([]);
  });

  it('transação: lê, confere versão e só escreve com sucesso', async () => {
    sdk.docs.set('Vendas/v1', { versao: 1 });
    const ok = await uow.emTransacao(async (t) => {
      const v = await t.exigirVersao({ colecao: 'loja/Vendas', id: 'v1' }, 1);
      if (!v.ok) return v;
      t.atualizarParcial({ colecao: 'loja/Vendas', id: 'v1' }, { status: 'cancelada' });
      return sucesso(await t.ler({ colecao: 'loja/Vendas', id: 'v2' }));
    });
    expect(ok).toEqual(sucesso(null));
    expect(sdk.chamadas).toEqual([['tx.update', { caminho: 'Vendas/v1' }, { status: 'cancelada' }]]);

    sdk.chamadas.length = 0;
    const conflito = await uow.emTransacao(async (t) => {
      t.mesclar({ colecao: 'loja/Vendas', id: 'v1' }, { a: 1 });
      return t.exigirVersao({ colecao: 'loja/Vendas', id: 'v1' }, 5);
    });
    expect(conflito).toMatchObject({ ok: false, erro: { codigo: 'concorrencia.conflito' } });
    expect(sdk.chamadas).toEqual([]);
  });

  it('transação: erro do SDK vira falha traduzida', async () => {
    sdk.tx.get.mockRejectedValueOnce({ code: 'unavailable' });
    const r = await uow.emTransacao(async (t) => sucesso(await t.ler({ colecao: 'loja/Vendas', id: 'v1' })));
    expect(r).toMatchObject({ ok: false, erro: { codigo: 'rede.indisponivel' } });
  });
});
