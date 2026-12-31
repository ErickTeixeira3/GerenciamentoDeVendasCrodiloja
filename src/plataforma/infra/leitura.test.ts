import { describe, expect, it, vi } from 'vitest';

import { erroApp } from '../dominio/erros';
import { declararColecao } from '../registros/colecoes';
import { criarRegistroDeColecoes } from '../registros/colecoes';
import { CONTEXTO_CRODILOJA } from '../../../tests/suporte/contextoCrodiloja';
import { criarFonteEmMemoria } from './fonteDeDados';
import { ouvirComEstado, type DocumentoLido, type EstadoDaLeitura } from './leitura';
import { criarBancoEmMemoria } from './unidadeDeTrabalho/memoria';

const DECLARACOES = criarRegistroDeColecoes([
  declararColecao('loja', 'Vendas', { dono: 'vendas' }),
  declararColecao('loja', 'Configuracoes', { dono: 'pagamentos', documento: 'formasPagamento' }),
]).congelar();

const aguardarAvisos = () => Promise.resolve();

function criarContextoTeste() {
  const banco = criarBancoEmMemoria({ agora: () => new Date('2026-12-01T00:00:00Z') });
  const ctx = criarFonteEmMemoria(banco, DECLARACOES).abrirSessao(CONTEXTO_CRODILOJA);
  return { banco, ctx };
}

const VENDAS = 'Empresas/crodiloja/Lojas/principal/Vendas';

describe('ouvirComEstado', () => {
  it('começa em carregando e vai a pronto a cada mudança', () => {
    const estados: EstadoDaLeitura<number>[] = [];
    const cancelar = vi.fn<() => void>();
    const devolvido = ouvirComEstado<number>(
      (aoMudar) => {
        aoMudar(1);
        aoMudar(2);
        return cancelar;
      },
      (e) => estados.push(e),
    );
    expect(estados).toEqual([
      { situacao: 'carregando' },
      { situacao: 'pronto', valor: 1 },
      { situacao: 'pronto', valor: 2 },
    ]);
    expect(devolvido).toBe(cancelar);
  });

  it('vai a erro quando o listener falha', () => {
    const estados: EstadoDaLeitura<number>[] = [];
    const erro = erroApp('rede.indisponivel');
    ouvirComEstado<number>(
      (_aoMudar, aoFalhar) => {
        aoFalhar(erro);
        return () => undefined;
      },
      (e) => estados.push(e),
    );
    expect(estados).toEqual([{ situacao: 'carregando' }, { situacao: 'erro', erro }]);
  });
});

describe('leitor em memória', () => {
  it('ouve a coleção (sem subcoleções), ordenada, e entrega de novo a cada gravação', async () => {
    const { banco, ctx } = criarContextoTeste();
    banco.semear(`${VENDAS}/a`, { criadoEm: new Date('2026-12-01T00:00:00Z') });
    banco.semear(`${VENDAS}/b`, { criadoEm: new Date('2026-12-02T00:00:00Z') });
    banco.semear(`${VENDAS}/c`, {});
    banco.semear(`${VENDAS}/a/Itens/i1`, { x: 1 });
    const entregas: string[][] = [];
    const cancelar = ctx.leitor.ouvirColecao(
      'loja/Vendas',
      { campo: 'criadoEm', direcao: 'desc' },
      (docs: readonly DocumentoLido[]) => entregas.push(docs.map((d) => d.id)),
      () => undefined,
    );
    await aguardarAvisos();
    // F15-T01 (AF-35): como no Firestore, quem não tem o campo da ordem fica de fora (antes, o `c` vinha no fim).
    expect(entregas).toEqual([['b', 'a']]);

    const lote = ctx.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: 'd' }, { criadoEm: new Date('2026-12-03T00:00:00Z') });
    lote.enviar();
    expect(entregas.at(-1)).toEqual(['d', 'b', 'a']);

    cancelar();
    banco.semear(`${VENDAS}/e`, {});
    const lote2 = ctx.unidadeDeTrabalho.lote();
    lote2.criar({ colecao: 'loja/Vendas', id: 'f' }, {});
    lote2.enviar();
    expect(entregas).toHaveLength(2);
  });

  it('ordem crescente e sem ordem', async () => {
    const { banco, ctx } = criarContextoTeste();
    banco.semear(`${VENDAS}/a`, { n: 2 });
    banco.semear(`${VENDAS}/b`, { n: 1 });
    banco.semear(`${VENDAS}/c`, { n: 1 });
    const crescente: string[][] = [];
    const semOrdem: string[][] = [];
    ctx.leitor.ouvirColecao(
      'loja/Vendas',
      { campo: 'n', direcao: 'asc' },
      (d) => crescente.push(d.map((x) => x.id)),
      () => undefined,
    );
    ctx.leitor.ouvirColecao(
      'loja/Vendas',
      null,
      (d) => semOrdem.push(d.map((x) => x.id)),
      () => undefined,
    );
    await aguardarAvisos();
    expect(crescente).toEqual([['b', 'c', 'a']]);
    expect(semOrdem).toEqual([['a', 'b', 'c']]);
  });

  it('ouve um documento (null quando não existe) e lê do cache, direto e do servidor', async () => {
    const { ctx } = criarContextoTeste();
    const alvo = { colecao: 'loja/Configuracoes/formasPagamento' };
    const entregas: unknown[] = [];
    ctx.leitor.ouvirDocumento(
      alvo,
      (d) => entregas.push(d),
      () => undefined,
    );
    await aguardarAvisos();
    expect(entregas).toEqual([null]);
    expect(await ctx.leitor.lerDoCache(alvo)).toBeNull();
    expect(await ctx.leitor.lerDocumento(alvo)).toBeNull();

    const lote = ctx.unidadeDeTrabalho.lote();
    lote.mesclar(alvo, { pix: { taxa: 0 } });
    lote.enviar();
    expect(entregas.at(-1)).toEqual({ pix: { taxa: 0 } });
    expect(await ctx.leitor.lerDoCache(alvo)).toEqual({ pix: { taxa: 0 } });
    expect(await ctx.leitor.lerDocumento(alvo)).toEqual({ pix: { taxa: 0 } });
    expect(await ctx.leitor.lerDoServidor(alvo)).toEqual({ pix: { taxa: 0 } });
  });

  it('lê Versoes/{n}, lerVersaoVigente e consultarColecao com filtros e limite', async () => {
    const { banco, ctx } = criarContextoTeste();
    banco.semear(`${VENDAS}/v1`, { versao: 2, nome: 'atual' });
    banco.semear(`${VENDAS}/v1/Versoes/1`, { versao: 1, nome: 'v1', vigenteDesde: new Date('2026-12-01T10:00:00Z') });
    banco.semear(`${VENDAS}/v1/Versoes/2`, { versao: 2, nome: 'v2', vigenteDesde: new Date('2026-12-05T10:00:00Z') });

    expect(await ctx.leitor.lerDocumento({ colecao: 'loja/Vendas', id: 'v1', versao: 1 })).toMatchObject({
      nome: 'v1',
    });
    expect(
      await ctx.leitor.lerVersaoVigente({ colecao: 'loja/Vendas', id: 'v1' }, new Date('2026-12-03T00:00:00Z')),
    ).toMatchObject({ nome: 'v1' });
    expect(
      await ctx.leitor.lerVersaoVigente({ colecao: 'loja/Vendas', id: 'v1' }, new Date('2026-12-06T00:00:00Z')),
    ).toMatchObject({ nome: 'v2' });
    // Antes de qualquer versão gravada, cai para Versoes/1 (e depois documento atual)
    expect(
      await ctx.leitor.lerVersaoVigente({ colecao: 'loja/Vendas', id: 'v1' }, new Date('2026-11-01T00:00:00Z')),
    ).toMatchObject({ nome: 'v1' });

    banco.semear(`${VENDAS}/v2`, { origemId: 'o1', total: 20 });
    banco.semear(`${VENDAS}/v3`, { origemId: 'o1', total: 50 });
    banco.semear(`${VENDAS}/v4`, { origemId: 'o2', total: 30 });
    const achadas = await ctx.leitor.consultarColecao(
      'loja/Vendas',
      [
        { campo: 'origemId', op: '==', valor: 'o1' },
        { campo: 'total', op: '>=', valor: 20 },
      ],
      { campo: 'total', direcao: 'desc' },
      1,
    );
    expect(achadas.map((d) => d.id)).toEqual(['v3']);
  });

  it('suporta __name__, array-contains, array-contains-any, in, contarColecao, ouvirColecaoComFiltros e paginação', async () => {
    const { banco, ctx } = criarContextoTeste();
    banco.semear(`${VENDAS}/2026-12-01`, { status: 'ativa', categorias: ['c1', 'c2'], em: 1 });
    banco.semear(`${VENDAS}/2026-12-02`, { status: 'ativa', categorias: ['c2'], em: 2 });
    banco.semear(`${VENDAS}/2026-12-03`, { status: 'cancelada', categorias: ['c1'], em: 3 });

    const porId = await ctx.leitor.consultarColecao('loja/Vendas', [
      { campo: '__name__', op: '>=', valor: '2026-12-01' },
      { campo: '__name__', op: '<=', valor: '2026-12-02' },
    ]);
    expect(porId.map((d) => d.id)).toEqual(['2026-12-01', '2026-12-02']);

    expect(
      await ctx.leitor.contarColecao('loja/Vendas', [
        { campo: 'status', op: '==', valor: 'ativa' },
        { campo: 'categorias', op: 'array-contains-any', valor: ['c1', 'c3'] },
      ]),
    ).toBe(1);
    expect(
      await ctx.leitor.contarColecao('loja/Vendas', [{ campo: 'categorias', op: 'array-contains', valor: 'c2' }]),
    ).toBe(2);
    expect(
      await ctx.leitor.contarColecao('loja/Vendas', [{ campo: 'status', op: 'in', valor: ['ativa', 'cancelada'] }]),
    ).toBe(3);

    const p1 = await ctx.leitor.consultarColecaoPaginada('loja/Vendas', {
      filtros: [{ campo: 'status', op: '==', valor: 'ativa' }],
      ordem: { campo: 'em', direcao: 'desc' },
      limite: 1,
    });
    expect(p1.documentos.map((d) => d.id)).toEqual(['2026-12-02']);
    expect(p1.temMais).toBe(true);

    const p2 = await ctx.leitor.consultarColecaoPaginada('loja/Vendas', {
      filtros: [{ campo: 'status', op: '==', valor: 'ativa' }],
      ordem: { campo: 'em', direcao: 'desc' },
      limite: 1,
      cursor: p1.proximoCursor,
    });
    expect(p2.documentos.map((d) => d.id)).toEqual(['2026-12-01']);
    expect(p2.temMais).toBe(false);

    const filtrados: string[][] = [];
    const parar = ctx.leitor.ouvirColecaoComFiltros(
      'loja/Vendas',
      [{ campo: 'status', op: '==', valor: 'ativa' }],
      { campo: 'em', direcao: 'asc' },
      (docs) => filtrados.push(docs.map((d) => d.id)),
      () => undefined,
    );
    await aguardarAvisos();
    expect(filtrados[0]).toEqual(['2026-12-01', '2026-12-02']);
    parar();

    // A primeira página ouvida (F14-T04.d): o cursor da consulta, e de novo a cada gravação.
    const paginas: string[][] = [];
    const pararPagina = ctx.leitor.ouvirPagina(
      'loja/Vendas',
      { filtros: [{ campo: 'status', op: '==', valor: 'ativa' }], ordem: { campo: 'em', direcao: 'desc' }, limite: 1 },
      (p) => paginas.push([...p.documentos.map((d) => d.id), String(p.proximoCursor), String(p.temMais)]),
      () => undefined,
    );
    await aguardarAvisos();
    expect(paginas).toEqual([['2026-12-02', '2026-12-02', 'true']]);
    const lote = ctx.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: '2026-12-04' }, { status: 'ativa', categorias: [], em: 4 });
    lote.enviar();
    expect(paginas.at(-1)).toEqual(['2026-12-04', '2026-12-04', 'true']);
    pararPagina();
  });
});
