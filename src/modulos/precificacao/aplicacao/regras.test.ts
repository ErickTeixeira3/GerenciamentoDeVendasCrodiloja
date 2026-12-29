// Casos de uso das regras de preço (F14-T07.c; AF-33, DoD-15), em memória: o id da origem (M4), o nome padrão, os
// ajustes e os preços gravados, a regra excluída recriada como restauração (D-87) e a exclusão que tira de `ativo`.
import { describe, expect, it } from 'vitest';

import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { criarContextoV2EmMemoria, DA_EMPRESA, DA_LOJA, LOJA_V2 } from '../../../../tests/suporte/contextoV2';
import { dadosDaRegra, pct, reais } from '../../../../tests/suporte/entidades';
import { COLECAO_DE_REGRAS, REGRAS_DE_PRECO } from '../colecoes';
import {
  alternarAtivoDaRegra,
  camposDaRegra,
  criarRegra,
  editarRegra,
  excluirRegra,
  type DependenciasDasRegras,
} from './regras';

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_REGRAS]);
  const deps: DependenciasDasRegras = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    regras: criarEntidadesV2(REGRAS_DE_PRECO, tudo.ctx, { entidade: 'RegraPreco', versionada: true, lojaId: LOJA_V2 }),
  };
  const ler = (id: string) => tudo.banco.ler(`${DA_LOJA}/RegrasPreco/${id}`);
  const acao = (id: string, versao: number) =>
    tudo.banco.ler(`${DA_EMPRESA}/Auditoria/RegraPreco-${id}-${versao}`)?.['acao'];
  return { ...tudo, deps, ler, acao };
}

describe('regras de preço: casos de uso (F14-T07.c)', () => {
  it('os campos gravados: o nome sem espaços ou o da origem, os ajustes ligados e cópias dos preços', () => {
    const precos = { p1: 900 };
    const regra = dadosDaRegra('o1', {
      nome: '  ',
      comissao: pct(5),
      descontoPadrao: reais(2),
      precosPorProduto: precos,
    });
    const campos = camposDaRegra(regra);
    expect(campos).toEqual({
      nome: 'Regra - o1',
      ativo: true,
      comissao: { modo: 'percentual', bp: 500 },
      descontoPadrao: { modo: 'valor', centavos: 200 },
      precosPorCategoriaCentavos: {},
      precosPorColecaoCentavos: {},
      precosPorProdutoCentavos: { p1: 900 },
    });
    expect(campos['precosPorProdutoCentavos']).not.toBe(regra.precosPorProduto);
    expect(camposDaRegra(dadosDaRegra('o1', { nome: ' Atacado ' }))).toMatchObject({ nome: 'Atacado', comissao: null });
  });

  it('cria com o id da origem; a segunda regra da origem é recusada; editar, pausar e excluir sobem a versão', async () => {
    const t = preparar();
    expect(await criarRegra(t.deps, dadosDaRegra('o1'))).toEqual({ ok: true, valor: { id: 'o1' } });
    expect(t.acao('o1', 1)).toBe('criar');
    expect(await criarRegra(t.deps, dadosDaRegra('o1'))).toMatchObject({ ok: false });

    expect(await editarRegra(t.deps, 'o1', dadosDaRegra('o1', { nome: 'Atacado' }))).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(await alternarAtivoDaRegra(t.deps, 'o1', true)).toMatchObject({ ok: true });
    expect(t.ler('o1')).toMatchObject({ nome: 'Atacado', ativo: false, versao: 3 });
    expect([t.acao('o1', 2), t.acao('o1', 3)]).toEqual(['editar', 'editar']);

    expect(await excluirRegra(t.deps, 'o1')).toMatchObject({ ok: true });
    expect(t.ler('o1')).toMatchObject({ excluido: true, ativo: false, excluidoPorUid: 'u1', versao: 4 });
    expect(t.acao('o1', 4)).toBe('excluir');
  });

  it('recriar a regra de uma origem excluída restaura com o conteúdo novo (D-87)', async () => {
    const t = preparar();
    await criarRegra(t.deps, dadosDaRegra('o1', { nome: 'Antiga', precosPorProduto: { p1: 100 } }));
    await excluirRegra(t.deps, 'o1');
    const nova = dadosDaRegra('o1', { nome: 'Nova', precosPorProduto: { p2: 200 } });
    expect(await criarRegra(t.deps, nova)).toEqual({ ok: true, valor: { id: 'o1' } });
    expect(t.ler('o1')).toMatchObject({
      nome: 'Nova',
      ativo: true,
      excluido: false,
      excluidoEm: null,
      excluidoPorUid: null,
      precosPorProdutoCentavos: { p2: 200 },
      versao: 3,
    });
    expect(t.acao('o1', 3)).toBe('restaurar');
  });

  it('a regra que não está no cache não existe', async () => {
    const t = preparar();
    const inexistente = falha(erroApp('documento.inexistente', { detalhes: { colecao: REGRAS_DE_PRECO, id: 'o9' } }));
    expect(await editarRegra(t.deps, 'o9', dadosDaRegra('o9'))).toEqual(inexistente);
    expect(await alternarAtivoDaRegra(t.deps, 'o9', true)).toEqual(inexistente);
    expect(await excluirRegra(t.deps, 'o9')).toEqual(inexistente);
  });
});
