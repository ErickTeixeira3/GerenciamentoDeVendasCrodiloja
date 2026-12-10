import { describe, expect, it, vi } from 'vitest';

import { erroApp } from '@plataforma/dominio/erros';
import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import type { Leitor } from '@plataforma/infra/leitura';
import { COLECAO_DE_VENDAS } from '../colecoes';
import { criarRepositoriosDeVendas } from './repositorios';

describe('repositório de vendas', () => {
  it('ouve da mais recente para a mais antiga; a tela recebe as não excluídas', async () => {
    const { banco, ctx } = criarContextoEmMemoria([COLECAO_DE_VENDAS]);
    banco.semear('Vendas/a', { criadoEm: new Date('2026-12-01T00:00:00Z'), total: 10 });
    banco.semear('Vendas/b', { criadoEm: new Date('2026-12-02T00:00:00Z'), total: 20 });
    banco.semear('Vendas/c', { criadoEm: new Date('2026-12-03T00:00:00Z'), excluido: true });
    const { vendas } = criarRepositoriosDeVendas(ctx);
    let tela: Record<string, unknown>[] = [];
    const cancelar = vendas.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    const estados: { situacao: string; valor?: { id: string }[] }[] = [];
    vendas.ouvir((e) => estados.push(e));
    await aguardarAvisos();
    expect(tela.map((v) => v['id'])).toEqual(['b', 'a']);
    expect(estados.at(-1)?.valor?.map((v) => v.id)).toEqual(['c', 'b', 'a']);
    cancelar();
  });

  it('se a consulta ordenada falhar, escuta sem ordem (a reserva de hoje)', () => {
    const { ctx } = criarContextoEmMemoria([COLECAO_DE_VENDAS]);
    const cancelamentos = [vi.fn<() => void>(), vi.fn<() => void>()];
    const chamadas: (string | null)[] = [];
    const leitor: Leitor = {
      ...ctx.leitor,
      ouvirColecao(_chave, ordem, aoMudar, aoFalhar) {
        const indice = chamadas.push(ordem?.campo ?? null) - 1;
        if (ordem) aoFalhar(erroApp('permissao.negada'));
        else aoMudar([{ id: 'x', dados: {} }]);
        return cancelamentos[indice] ?? (() => undefined);
      },
    };
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { vendas } = criarRepositoriosDeVendas({ ...ctx, leitor });
    let tela: Record<string, unknown>[] = [];
    const cancelar = vendas.ouvirParaTelaV1(
      (l) => (tela = l),
      () => undefined,
    );
    expect(chamadas).toEqual(['criadoEm', null]);
    expect(tela.map((v) => v['id'])).toEqual(['x']);
    expect(aviso).toHaveBeenCalledWith('Fallback ao escutar Vendas:', expect.anything());
    cancelar();
    expect(cancelamentos[0]).toHaveBeenCalledOnce();
    expect(cancelamentos[1]).toHaveBeenCalledOnce();
    aviso.mockRestore();
  });
});
