import { describe, expect, it, vi } from 'vitest';

import { erroApp } from '../dominio/erros';
import { declararColecao } from '../registros/colecoes';
import { criarRegistroDeColecoes } from '../registros/colecoes';
import { CONTEXTO_CRODILOJA, criarFonteEmMemoria } from './fonteDeDados';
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
    expect(entregas).toEqual([['b', 'a', 'c']]);

    const lote = ctx.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: 'd' }, { criadoEm: new Date('2026-12-03T00:00:00Z') });
    lote.enviar();
    expect(entregas.at(-1)).toEqual(['d', 'b', 'a', 'c']);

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

  it('ouve um documento (null quando não existe) e lê do cache e direto', async () => {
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
  });
});
