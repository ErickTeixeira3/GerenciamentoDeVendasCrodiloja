// O evento `EstoqueAjustado` (D-69; F15-T05.g, AF-76): publicado por cada operação de estoque, só depois de gravada, com
// o mesmo resumo da auditoria.
import { describe, expect, it } from 'vitest';

import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { criarContextoV2EmMemoria, DA_EMPRESA } from '../../../../tests/suporte/contextoV2';
import { COLECAO_DE_DEPOSITOS, COLECAO_DE_ESTOQUES, COLECAO_DE_MOVIMENTOS, DOCUMENTO_DO_ESTOQUE } from '../colecoes';
import { criarRepositoriosDoEstoqueV2 } from './repositoriosV2';

const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
};

describe('estoque v2: evento', () => {
  it('cada operação de estoque publica o EstoqueAjustado depois de gravada; a que falha, não (D-69, AF-76)', async () => {
    const eventos: EventoDeDominio[] = [];
    const { banco, ctx } = criarContextoV2EmMemoria([
      COLECAO_DE_DEPOSITOS,
      COLECAO_DE_ESTOQUES,
      COLECAO_DE_MOVIMENTOS,
      DOCUMENTO_DO_ESTOQUE,
    ]);
    const estoque = criarRepositoriosDoEstoqueV2(ctx, { publicar: (e) => eventos.push(e) });
    const d1 = ok(await estoque.depositos.criar({ nome: 'Principal', padrao: true })).id;
    const d2 = ok(await estoque.depositos.criar({ nome: 'Filial' })).id;
    const definicao = { produtoId: 'p1', depositoId: d2, estoqueNaTela: null };
    ok(await estoque.casosDeUso.definir({ ...definicao, novo: 5 }));
    ok(await estoque.casosDeUso.definir({ ...definicao, novo: 5 })); // sem mudança, sem evento
    ok(await estoque.casosDeUso.repor([{ produtoId: 'p1', quantidade: 1 }], d2));
    const gravarAcerto = ok(await estoque.paraOCatalogo.prepararAcerto());
    const lote = ctx.unidadeDeTrabalho.lote();
    const depois = gravarAcerto(lote, { produtoId: 'p2', varianteId: 'p2', delta: 4, motivo: 'Estoque inicial' });
    expect(eventos).toHaveLength(2);
    expect(lote.enviar().ok).toBe(true);
    depois();
    ok(await estoque.depositos.excluir(d2, { transferirParaId: d1 }));
    banco.definirConexao(false);
    expect(await estoque.casosDeUso.definir({ ...definicao, novo: 9 })).toMatchObject({ ok: false });

    expect(eventos.map((e) => (e.dados as { acao: string }).acao)).toEqual([
      'definir',
      'repor',
      'definir',
      'transferir',
    ]);
    for (const e of eventos) {
      const auditoria = banco
        .caminhos()
        .find((c) => c.startsWith(`${DA_EMPRESA}/Auditoria/`) && c.includes(`-${e.agregadoId}-`));
      expect(banco.ler(auditoria ?? '')).toMatchObject({ evento: e.tipo, resumo: e.resumo });
    }
  });
});
