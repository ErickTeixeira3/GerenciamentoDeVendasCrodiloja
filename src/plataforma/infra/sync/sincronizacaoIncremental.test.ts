import { describe, expect, it, vi } from 'vitest';

import { criarArmazenamentoDaSessao } from '../../aplicacao/armazenamentoLocal';
import { erroApp } from '../../dominio/erros';
import { criarArmazenamentoEmMemoria } from '../adaptadores';
import type { AoFalhar, DocumentoLido, Leitor } from '../leitura';
import { MARGEM_SYNC_MS, ouvirColecaoIncremental } from './sincronizacaoIncremental';

const CONTEXTO = { uid: 'u1', empresaId: 'emp1', lojaId: 'loja1' };
const aguardar = () => new Promise((r) => setTimeout(r, 0));

function leitorSimulado(substituicoes: Partial<Leitor> = {}): Leitor {
  return {
    ouvirColecao: vi.fn<Leitor['ouvirColecao']>(() => () => undefined),
    ouvirColecaoComFiltros: vi.fn<Leitor['ouvirColecaoComFiltros']>(() => () => undefined),
    ouvirDocumento: vi.fn<Leitor['ouvirDocumento']>(() => () => undefined),
    lerDoCache: vi.fn<Leitor['lerDoCache']>(() => Promise.resolve(null)),
    lerDocumento: vi.fn<Leitor['lerDocumento']>(() => Promise.resolve(null)),
    lerVersaoVigente: vi.fn<Leitor['lerVersaoVigente']>(() => Promise.resolve(null)),
    consultarColecao: vi.fn<Leitor['consultarColecao']>(() => Promise.resolve([])),
    consultarColecaoPaginada: vi.fn<Leitor['consultarColecaoPaginada']>(() =>
      Promise.resolve({ documentos: [], proximoCursor: null, temMais: false }),
    ),
    contarColecao: vi.fn<Leitor['contarColecao']>(() => Promise.resolve(0)),
    lerColecaoDoCache: vi.fn<Leitor['lerColecaoDoCache']>(() => Promise.resolve([])),
    ...substituicoes,
  };
}

describe('ouvirColecaoIncremental (F9-T01)', () => {
  it('carga fria: escuta a coleção inteira e salva o maior atualizadoEm', () => {
    const base = criarArmazenamentoEmMemoria();
    const armazenamento = criarArmazenamentoDaSessao(base, CONTEXTO);
    const t1 = new Date('2026-12-10T10:00:00Z');
    const t2 = new Date('2026-12-11T12:00:00Z');
    const leitor = leitorSimulado({
      ouvirColecao: vi.fn<Leitor['ouvirColecao']>((_chave, _ordem, aoMudar) => {
        aoMudar([
          { id: 'p1', dados: { nome: 'A', atualizadoEm: t1 } },
          { id: 'p2', dados: { nome: 'B', atualizadoEm: t2 } },
        ]);
        return () => undefined;
      }),
    });
    const entregas: (readonly DocumentoLido[])[] = [];
    ouvirColecaoIncremental(
      {
        leitor,
        armazenamento,
        relogio: { agora: () => new Date('2026-12-12T00:00:00Z') },
        chave: 'empresa/Produtos',
      },
      (docs) => entregas.push(docs),
      () => undefined,
    );

    expect(leitor.ouvirColecao).toHaveBeenCalledTimes(1);
    expect(leitor.ouvirColecaoComFiltros).not.toHaveBeenCalled();
    expect(entregas[0]).toHaveLength(2);
    expect(
      armazenamento.lerJson(
        'sync',
        'empresa_Produtos',
        (v): v is { ultimaSyncMs: number } => typeof v === 'object' && v !== null && 'ultimaSyncMs' in v,
      ),
    ).toEqual({ ultimaSyncMs: t2.getTime() });
  });

  it('carga quente: emite cache na hora, aplica delta com margem de 5 min e não ressincroniza quando contagem bate', async () => {
    const base = criarArmazenamentoEmMemoria();
    const armazenamento = criarArmazenamentoDaSessao(base, CONTEXTO);
    const ultimaSync = new Date('2026-12-15T10:00:00Z').getTime();
    armazenamento.gravarJson('sync', 'empresa_Produtos', { ultimaSyncMs: ultimaSync });

    let enviarDelta: (docs: readonly DocumentoLido[]) => void = () => undefined;
    const leitor = leitorSimulado({
      lerColecaoDoCache: vi.fn<Leitor['lerColecaoDoCache']>(() =>
        Promise.resolve([
          { id: 'p1', dados: { nome: 'B', atualizadoEm: new Date(ultimaSync - 60_000) } },
          { id: 'p2', dados: { nome: 'A', atualizadoEm: new Date(ultimaSync) } },
        ]),
      ),
      ouvirColecaoComFiltros: vi.fn<Leitor['ouvirColecaoComFiltros']>((_chave, _filtros, _ordem, aoMudar) => {
        enviarDelta = aoMudar;
        return () => undefined;
      }),
      contarColecao: vi.fn<Leitor['contarColecao']>(() => Promise.resolve(2)),
    });

    const entregas: string[][] = [];
    ouvirColecaoIncremental(
      {
        leitor,
        armazenamento,
        relogio: { agora: () => new Date('2026-12-15T11:00:00Z') },
        chave: 'empresa/Produtos',
        ordem: { campo: 'nome', direcao: 'asc' },
      },
      (docs) => entregas.push(docs.map((d) => `${d.id}:${String(d.dados['nome'])}`)),
      () => undefined,
    );

    expect(leitor.ouvirColecao).not.toHaveBeenCalled();
    expect(leitor.ouvirColecaoComFiltros).toHaveBeenCalledWith(
      'empresa/Produtos',
      [{ campo: 'atualizadoEm', op: '>', valor: new Date(ultimaSync - MARGEM_SYNC_MS) }],
      null,
      expect.any(Function),
      expect.any(Function),
    );

    await aguardar();
    expect(entregas[0]).toEqual(['p2:A', 'p1:B']);
    expect(leitor.consultarColecao).not.toHaveBeenCalled();

    const tNovo = new Date('2026-12-15T10:30:00Z');
    enviarDelta([{ id: 'p1', dados: { nome: 'C', atualizadoEm: tNovo } }]);
    expect(entregas.at(-1)).toEqual(['p2:A', 'p1:C']);
  });

  it('carga quente: quando contagem diverge do cache, faz ressincronização completa e reconcilia', async () => {
    const base = criarArmazenamentoEmMemoria();
    const armazenamento = criarArmazenamentoDaSessao(base, CONTEXTO);
    armazenamento.gravarJson('sync', 'empresa_Produtos', { ultimaSyncMs: new Date('2026-12-15T10:00:00Z').getTime() });

    const leitor = leitorSimulado({
      lerColecaoDoCache: vi.fn<Leitor['lerColecaoDoCache']>(() =>
        Promise.resolve([{ id: 'p1', dados: { nome: 'A' } }]),
      ),
      contarColecao: vi.fn<Leitor['contarColecao']>(() => Promise.resolve(2)),
      consultarColecao: vi.fn<Leitor['consultarColecao']>(() =>
        Promise.resolve([
          { id: 'p1', dados: { nome: 'A' } },
          { id: 'p2', dados: { nome: 'B', atualizadoEm: new Date('2026-12-15T10:20:00Z') } },
        ]),
      ),
    });

    const entregas: string[][] = [];
    ouvirColecaoIncremental(
      {
        leitor,
        armazenamento,
        relogio: { agora: () => new Date('2026-12-15T11:00:00Z') },
        chave: 'empresa/Produtos',
      },
      (docs) => entregas.push(docs.map((d) => d.id)),
      () => undefined,
    );

    await aguardar();
    expect(leitor.consultarColecao).toHaveBeenCalledWith('empresa/Produtos', [], null);
    expect(entregas).toEqual([['p1'], ['p1', 'p2']]);
  });

  it('carga quente: preserva dados em caso de erro no listener delta e repassa aoFalhar (M8)', async () => {
    const base = criarArmazenamentoEmMemoria();
    const armazenamento = criarArmazenamentoDaSessao(base, CONTEXTO);
    armazenamento.gravarJson('sync', 'empresa_Produtos', { ultimaSyncMs: new Date('2026-12-15T10:00:00Z').getTime() });

    let falharDelta: AoFalhar = () => undefined;
    const cancelar = vi.fn<() => void>();
    const leitor = leitorSimulado({
      lerColecaoDoCache: vi.fn<Leitor['lerColecaoDoCache']>(() =>
        Promise.resolve([{ id: 'p1', dados: { nome: 'A' } }]),
      ),
      ouvirColecaoComFiltros: vi.fn<Leitor['ouvirColecaoComFiltros']>((_chave, _f, _o, _aoMudar, aoFalhar) => {
        falharDelta = aoFalhar;
        return cancelar;
      }),
      contarColecao: vi.fn<Leitor['contarColecao']>(() => Promise.resolve(1)),
    });

    const avisarErro = vi.fn<AoFalhar>();
    const entregas: string[][] = [];
    const parar = ouvirColecaoIncremental(
      {
        leitor,
        armazenamento,
        relogio: { agora: () => new Date('2026-12-15T11:00:00Z') },
        chave: 'empresa/Produtos',
      },
      (docs) => entregas.push(docs.map((d) => d.id)),
      avisarErro,
    );

    await aguardar();
    const err = erroApp('acesso.negado');
    falharDelta(err);
    expect(avisarErro).toHaveBeenCalledWith(err);
    expect(entregas).toEqual([['p1']]);

    parar();
    expect(cancelar).toHaveBeenCalledTimes(1);
  });
});
