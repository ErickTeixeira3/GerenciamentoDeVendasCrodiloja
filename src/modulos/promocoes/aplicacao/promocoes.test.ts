// Casos de uso das promoções (F14-T07.c; AF-33, DoD-15), em memória: os valores padrão dos campos, a promoção nova em
// todas as lojas com a ordem de criação, a edição que mantém as lojas gravadas (AF-32) e a exclusão que tira de `ativo`.
import { describe, expect, it } from 'vitest';

import { criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { erroApp, falha } from '@plataforma/dominio/erros';
import { AGORA_V2, criarContextoV2EmMemoria, DA_EMPRESA } from '../../../../tests/suporte/contextoV2';
import { dadosDaPromocao, reais } from '../../../../tests/suporte/entidades';
import { COLECAO_DE_PROMOCOES, PROMOCOES } from '../colecoes';
import {
  alternarAtivoDaPromocao,
  camposDaPromocao,
  criarPromocao,
  editarPromocao,
  excluirPromocao,
  lojasGravadas,
  type DependenciasDasPromocoes,
} from './promocoes';

function preparar() {
  const tudo = criarContextoV2EmMemoria([COLECAO_DE_PROMOCOES]);
  const deps: DependenciasDasPromocoes = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    relogio: tudo.ctx.relogio,
    promocoes: criarEntidadesV2(PROMOCOES, tudo.ctx, { entidade: 'Promocao', versionada: true, lojaId: null }),
  };
  const ler = (id: string) => tudo.banco.ler(`${DA_EMPRESA}/Promocoes/${id}`);
  const ok = <T>(r: { ok: true; valor: T } | { ok: false; erro: { codigo: string } }): T => {
    if (!r.ok) throw new Error(r.erro.codigo);
    return r.valor;
  };
  return { ...tudo, deps, ler, ok };
}

describe('promoções: casos de uso (F14-T07.c)', () => {
  it('os campos gravados têm valor padrão: nome, tipo de alvo, quantidade mínima inteira ≥ 1 e modo', () => {
    const campos = camposDaPromocao(
      dadosDaPromocao({ nome: ' ', tipoAlvo: '', quantidadeMinima: 0, modoAplicacao: '', desconto: reais(5) }),
    );
    expect(campos).toEqual({
      nome: 'Promoção sem nome',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: ['c1'],
      quantidadeMinima: 1,
      modoAplicacao: 'lote',
      desconto: { modo: 'valor', centavos: 500 },
    });
    expect(camposDaPromocao(dadosDaPromocao({ quantidadeMinima: 2.7, modoAplicacao: 'atingiu' }))).toMatchObject({
      quantidadeMinima: 2,
      modoAplicacao: 'atingiu',
      desconto: { modo: 'percentual', bp: 1000 },
    });
  });

  it('a nova vale em todas as lojas, com as origens escolhidas e a ordem da criação', async () => {
    const t = preparar();
    const { id } = t.ok(await criarPromocao(t.deps, dadosDaPromocao({ origemIds: ['o1'] })));
    expect(t.ler(id)).toMatchObject({
      escopo: { lojaIds: null, origemIds: ['o1'] },
      ordem: AGORA_V2.getTime(),
      tipo: 'quantidade',
      versao: 1,
    });
  });

  it('a edição não troca o modo nem o tipo de uma promoção que esta versão não conhece (AF-76)', async () => {
    const t = preparar();
    const { id } = t.ok(await criarPromocao(t.deps, dadosDaPromocao()));
    const nova = { tipo: 'progressiva', modoAplicacao: 'leve3pague2' };
    t.banco.semear(`${DA_EMPRESA}/Promocoes/${id}`, { ...t.ler(id), ...nova });
    t.ok(await editarPromocao(t.deps, id, dadosDaPromocao({ nome: 'Outro nome', modoAplicacao: 'leve3pague2' })));
    expect(t.ler(id)).toMatchObject({ ...nova, nome: 'Outro nome' });
  });

  it('a edição mantém as lojas gravadas no escopo e troca as origens (AF-32); pausar e excluir', async () => {
    const t = preparar();
    const { id } = t.ok(await criarPromocao(t.deps, dadosDaPromocao()));
    t.banco.semear(`${DA_EMPRESA}/Promocoes/${id}`, { ...t.ler(id), escopo: { lojaIds: ['l1'], origemIds: null } });
    t.ok(await editarPromocao(t.deps, id, dadosDaPromocao({ nome: 'Leve 4', origemIds: ['o2'] })));
    expect(t.ler(id)).toMatchObject({ nome: 'Leve 4', escopo: { lojaIds: ['l1'], origemIds: ['o2'] }, versao: 2 });

    t.ok(await alternarAtivoDaPromocao(t.deps, id, true));
    t.ok(await excluirPromocao(t.deps, id));
    expect(t.ler(id)).toMatchObject({ ativo: false, excluido: true, versao: 4 });
    expect(t.banco.ler(`${DA_EMPRESA}/Auditoria/Promocao-${id}-4`)).toMatchObject({ acao: 'excluir' });
  });

  it('as lojas gravadas: sem escopo ou sem lista, todas; a promoção fora do cache não existe', async () => {
    expect(lojasGravadas({})).toBeNull();
    expect(lojasGravadas({ escopo: { lojaIds: 'l1' } })).toBeNull();
    expect(lojasGravadas({ escopo: { lojaIds: ['l1', 'l2'] } })).toEqual(['l1', 'l2']);
    const t = preparar();
    expect(await editarPromocao(t.deps, 'x', dadosDaPromocao())).toEqual(
      falha(erroApp('documento.inexistente', { detalhes: { colecao: PROMOCOES, id: 'x' } })),
    );
  });
});
