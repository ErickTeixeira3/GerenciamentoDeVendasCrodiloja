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
    ouvirColecaoNoCache: vi.fn<Leitor['ouvirColecaoNoCache']>(() => () => undefined),
    ouvirFiltrosComSincronia: vi.fn<Leitor['ouvirFiltrosComSincronia']>(() => () => undefined),
    ouvirDocumento: vi.fn<Leitor['ouvirDocumento']>(() => () => undefined),
    lerDoCache: vi.fn<Leitor['lerDoCache']>(() => Promise.resolve(null)),
    lerDocumento: vi.fn<Leitor['lerDocumento']>(() => Promise.resolve(null)),
    lerDoServidor: vi.fn<Leitor['lerDoServidor']>(() => Promise.resolve(null)),
    lerVersaoVigente: vi.fn<Leitor['lerVersaoVigente']>(() => Promise.resolve(null)),
    consultarColecao: vi.fn<Leitor['consultarColecao']>(() => Promise.resolve([])),
    consultarColecaoPaginada: vi.fn<Leitor['consultarColecaoPaginada']>(() =>
      Promise.resolve({ documentos: [], proximoCursor: null, temMais: false }),
    ),
    ouvirPagina: vi.fn<Leitor['ouvirPagina']>(() => () => undefined),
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
    expect(leitor.ouvirFiltrosComSincronia).not.toHaveBeenCalled();
    expect(leitor.ouvirColecaoNoCache).not.toHaveBeenCalled();
    expect(entregas[0]).toHaveLength(2);
    expect(
      armazenamento.lerJson(
        'sync',
        'empresa_Produtos',
        (v): v is { ultimaSyncMs: number } => typeof v === 'object' && v !== null && 'ultimaSyncMs' in v,
      ),
    ).toEqual({ ultimaSyncMs: t2.getTime() });
  });

  it('carga quente: a lista vem do cache, o delta tem a margem de 5 min e a contagem que bate não relê', async () => {
    const quente = montarQuente({ total: 2 });
    quente.cache([
      { id: 'p1', dados: { nome: 'B', atualizadoEm: new Date(ULTIMA_SYNC - 60_000) } },
      { id: 'p2', dados: { nome: 'A', atualizadoEm: new Date(ULTIMA_SYNC) } },
    ]);
    expect(quente.leitor.ouvirColecao).not.toHaveBeenCalled();
    expect(quente.leitor.ouvirFiltrosComSincronia).toHaveBeenCalledWith(
      'empresa/Produtos',
      [{ campo: 'atualizadoEm', op: '>', valor: new Date(ULTIMA_SYNC - MARGEM_SYNC_MS) }],
      expect.any(Function),
      expect.any(Function),
    );
    expect(quente.entregas).toEqual([['p2:A', 'p1:B']]);

    // O delta traz a edição de outro aparelho para o cache: a lista sai do cache, e a marca, do delta.
    const tNovo = new Date('2026-12-15T10:30:00Z');
    quente.cache([
      { id: 'p1', dados: { nome: 'C', atualizadoEm: tNovo } },
      { id: 'p2', dados: { nome: 'A', atualizadoEm: new Date(ULTIMA_SYNC) } },
    ]);
    quente.delta([{ id: 'p1', dados: { nome: 'C', atualizadoEm: tNovo } }], true);
    await aguardar();
    expect(quente.entregas.at(-1)).toEqual(['p2:A', 'p1:C']);
    expect(quente.marca()).toEqual({ ultimaSyncMs: tNovo.getTime() });
    expect(quente.leitor.contarColecao).toHaveBeenCalledTimes(1);
    expect(quente.leitor.consultarColecao).not.toHaveBeenCalled();
  });

  it('carga quente: o que o próprio aparelho cria, edita e exclui aparece na hora, sem o delta (AF-06)', () => {
    const quente = montarQuente({ total: 2 });
    quente.cache([
      { id: 'p1', dados: { nome: 'A', atualizadoEm: new Date(ULTIMA_SYNC) } },
      { id: 'p2', dados: { nome: 'B', atualizadoEm: new Date(ULTIMA_SYNC) } },
    ]);
    // Gravações pendentes (sem rede): o horário do servidor ainda não existe, e o delta não as vê.
    quente.cache([
      { id: 'p1', dados: { nome: 'A2', atualizadoEm: null } },
      { id: 'p2', dados: { nome: 'B', atualizadoEm: new Date(ULTIMA_SYNC) } },
      { id: 'p3', dados: { nome: 'Novo', atualizadoEm: null } },
    ]);
    expect(quente.entregas.at(-1)).toEqual(['p1:A2', 'p2:B', 'p3:Novo']);
    // Um documento que sai do cache sai da lista.
    quente.cache([
      { id: 'p1', dados: { nome: 'A2', atualizadoEm: null } },
      { id: 'p3', dados: { nome: 'Novo', atualizadoEm: null } },
    ]);
    expect(quente.entregas.at(-1)).toEqual(['p1:A2', 'p3:Novo']);
    expect(quente.leitor.contarColecao).not.toHaveBeenCalled();
    expect(quente.marca()).toEqual({ ultimaSyncMs: ULTIMA_SYNC });
  });

  it('carga quente: a contagem é conferida uma vez, quando o delta fica em dia com o servidor', async () => {
    const quente = montarQuente({ total: 1 });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    quente.delta([], false);
    await aguardar();
    expect(quente.leitor.contarColecao).not.toHaveBeenCalled();
    quente.delta([], true);
    quente.delta([], true);
    await aguardar();
    expect(quente.leitor.contarColecao).toHaveBeenCalledTimes(1);
    expect(quente.leitor.consultarColecao).not.toHaveBeenCalled();
  });

  it('carga quente: o documento novo de outro aparelho, trazido pelo delta, não faz reler a coleção', async () => {
    const quente = montarQuente({ total: 2 });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    const tNovo = new Date('2026-12-15T10:20:00Z');
    quente.cache([
      { id: 'p1', dados: { nome: 'A' } },
      { id: 'p2', dados: { nome: 'B', atualizadoEm: tNovo } },
    ]);
    quente.delta([{ id: 'p2', dados: { nome: 'B', atualizadoEm: tNovo } }], true);
    await aguardar();
    expect(quente.entregas.at(-1)).toEqual(['p1:A', 'p2:B']);
    expect(quente.leitor.consultarColecao).not.toHaveBeenCalled();
  });

  it('carga quente: se o cache ainda diverge da contagem, relê a coleção inteira e grava a marca', async () => {
    const quente = montarQuente({
      total: 2,
      todos: [
        { id: 'p1', dados: { nome: 'A' } },
        { id: 'p2', dados: { nome: 'B', atualizadoEm: new Date('2026-12-15T10:20:00Z') } },
      ],
    });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    quente.delta([], true);
    await aguardar();
    expect(quente.leitor.consultarColecao).toHaveBeenCalledWith('empresa/Produtos', []);
    expect(quente.marca()).toEqual({ ultimaSyncMs: new Date('2026-12-15T10:20:00Z').getTime() });
  });

  it('carga quente: erros da conferência vão para o registrarErro, sem parar a tela', async () => {
    const semContagem = erroApp('cota.esgotada');
    const quente = montarQuente({ falhaNaContagem: semContagem });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    quente.delta([], true);
    await aguardar();
    expect(quente.registrarErro).toHaveBeenCalledWith(semContagem);
    expect(quente.aoFalhar).not.toHaveBeenCalled();

    const semReleitura = erroApp('acesso.negado');
    const outra = montarQuente({ total: 5, falhaNaReleitura: semReleitura });
    outra.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    outra.delta([], true);
    await aguardar();
    expect(outra.registrarErro).toHaveBeenCalledWith(semReleitura);
    expect(outra.entregas).toEqual([['p1:A']]);
  });

  it('carga quente: a rede que cai na conferência não vai para o ErrosApp, e ela é refeita quando a rede volta', async () => {
    const quente = montarQuente({ falhaNaContagem: erroApp('rede.indisponivel') });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    quente.delta([], true);
    await aguardar();
    expect(quente.registrarErro).not.toHaveBeenCalled();
    quente.delta([], false);
    vi.mocked(quente.leitor.contarColecao).mockResolvedValue(1);
    quente.delta([], true);
    quente.delta([], true);
    await aguardar();
    expect(quente.leitor.contarColecao).toHaveBeenCalledTimes(2);
    expect(quente.leitor.consultarColecao).not.toHaveBeenCalled();
  });

  it('carga quente: erro de um listener vai para o aoFalhar (M8); parar encerra os dois e nada mais chega', async () => {
    const quente = montarQuente({ total: 1 });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    const err = erroApp('acesso.negado');
    quente.falharDelta(err);
    expect(quente.aoFalhar).toHaveBeenCalledWith(err);
    expect(quente.entregas).toEqual([['p1:A']]);

    quente.parar();
    expect(quente.pararCache).toHaveBeenCalledTimes(1);
    expect(quente.pararDelta).toHaveBeenCalledTimes(1);
    quente.cache([{ id: 'p2', dados: { nome: 'B' } }]);
    quente.delta([{ id: 'p2', dados: { nome: 'B', atualizadoEm: new Date() } }], true);
    await aguardar();
    expect(quente.entregas).toEqual([['p1:A']]);
    expect(quente.leitor.contarColecao).not.toHaveBeenCalled();
    expect(quente.marca()).toEqual({ ultimaSyncMs: ULTIMA_SYNC });
  });

  it('carga quente: depois de parar, a conferência em andamento não relê nem grava', async () => {
    let contar: (total: number) => void = () => undefined;
    const quente = montarQuente({ contagemPendente: (r) => (contar = r) });
    quente.cache([{ id: 'p1', dados: { nome: 'A' } }]);
    quente.delta([], true);
    quente.parar();
    contar(9);
    await aguardar();
    expect(quente.leitor.consultarColecao).not.toHaveBeenCalled();
  });
});

const ULTIMA_SYNC = new Date('2026-12-15T10:00:00Z').getTime();

interface OpcoesDoQuente {
  readonly total?: number;
  readonly todos?: readonly DocumentoLido[];
  readonly falhaNaContagem?: unknown;
  readonly falhaNaReleitura?: unknown;
  readonly contagemPendente?: (resolver: (total: number) => void) => void;
}

/** Uma carga quente (com a marca gravada) sobre um leitor simulado, com o cache e o delta na mão do teste. */
function montarQuente(o: OpcoesDoQuente = {}) {
  const base = criarArmazenamentoEmMemoria();
  const armazenamento = criarArmazenamentoDaSessao(base, CONTEXTO);
  armazenamento.gravarJson('sync', 'empresa_Produtos', { ultimaSyncMs: ULTIMA_SYNC });
  let cache: (docs: readonly DocumentoLido[]) => void = () => undefined;
  let delta: (docs: readonly DocumentoLido[], sincronizado: boolean) => void = () => undefined;
  let falharDelta: AoFalhar = () => undefined;
  const pararCache = vi.fn<() => void>();
  const pararDelta = vi.fn<() => void>();
  const leitor = leitorSimulado({
    ouvirColecaoNoCache: vi.fn<Leitor['ouvirColecaoNoCache']>((_chave, aoMudar) => {
      cache = aoMudar;
      return pararCache;
    }),
    ouvirFiltrosComSincronia: vi.fn<Leitor['ouvirFiltrosComSincronia']>((_chave, _filtros, aoMudar, aoFalhar) => {
      delta = aoMudar;
      falharDelta = aoFalhar;
      return pararDelta;
    }),
    contarColecao: vi.fn<Leitor['contarColecao']>(() => {
      if (o.contagemPendente) {
        const pendente = o.contagemPendente;
        return new Promise<number>((resolver) => pendente(resolver));
      }
      return o.falhaNaContagem === undefined ? Promise.resolve(o.total ?? 0) : Promise.reject(o.falhaNaContagem);
    }),
    consultarColecao: vi.fn<Leitor['consultarColecao']>(() =>
      o.falhaNaReleitura === undefined ? Promise.resolve(o.todos ?? []) : Promise.reject(o.falhaNaReleitura),
    ),
  });
  const entregas: string[][] = [];
  const aoFalhar = vi.fn<AoFalhar>();
  const registrarErro = vi.fn<(erro: unknown) => void>();
  const parar = ouvirColecaoIncremental(
    {
      leitor,
      armazenamento,
      relogio: { agora: () => new Date('2026-12-15T11:00:00Z') },
      chave: 'empresa/Produtos',
      ordem: { campo: 'nome', direcao: 'asc' },
      registrarErro,
    },
    (docs) => entregas.push(docs.map((d) => `${d.id}:${String(d.dados['nome'])}`)),
    aoFalhar,
  );
  return {
    leitor,
    entregas,
    aoFalhar,
    registrarErro,
    parar,
    pararCache,
    pararDelta,
    cache: (docs: readonly DocumentoLido[]) => cache(docs),
    delta: (docs: readonly DocumentoLido[], sincronizado: boolean) => delta(docs, sincronizado),
    falharDelta: (erro: Parameters<AoFalhar>[0]) => falharDelta(erro),
    marca: () =>
      armazenamento.lerJson(
        'sync',
        'empresa_Produtos',
        (v): v is { ultimaSyncMs: number } => typeof v === 'object' && v !== null && 'ultimaSyncMs' in v,
      ),
  };
}
