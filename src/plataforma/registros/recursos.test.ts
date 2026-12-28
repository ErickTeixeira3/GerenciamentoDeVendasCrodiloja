import { describe, expect, it } from 'vitest';

import { conferirPartesDeUi, montarAbas, montarSecoes, type AbaDef, type SecaoDef } from './modulo';

const secao = (id: string, extra: Partial<SecaoDef<string>> = {}): SecaoDef<string> => ({
  id,
  rotulo: `rotulo.${id}`,
  ordem: 10,
  icone: 'icone',
  ...extra,
});
const aba = (secaoId: string, sub: string, extra: Partial<AbaDef<string>> = {}): AbaDef<string> => ({
  secao: secaoId,
  sub,
  ordem: 10,
  rotulo: `rotulo.${sub}`,
  carregarTela: async () => Promise.resolve({ default: sub }),
  ...extra,
});

describe('recurso do plano nas seções, nas abas e nos módulos de interface (F14-T02.c; D-59, AF-29)', () => {
  it('a seção e a aba herdam o recurso do módulo; o próprio, quando o módulo não pede nenhum', () => {
    const modulos = [
      { id: 'base', secoes: [secao('produtos'), secao('extra', { requerRecurso: 'fotos' })] },
      { id: 'lotes', requerRecurso: 'lotes', secoes: [secao('validade')], abas: [aba('produtos', 'lotes')] },
      { id: 'outro', secoes: [], abas: [aba('produtos', 'fotos', { requerRecurso: 'fotos' })] },
    ];
    const secoes = montarSecoes(modulos);
    expect(Object.fromEntries(secoes.map((s) => [s.id, s.requerRecurso]))).toEqual({
      produtos: undefined,
      extra: 'fotos',
      validade: 'lotes',
    });
    const abas = montarAbas(modulos, secoes).get('produtos') ?? [];
    expect(Object.fromEntries(abas.map((a) => [a.sub, a.requerRecurso]))).toEqual({ lotes: 'lotes', fotos: 'fotos' });
  });

  it('um recurso da seção ou da aba diferente do recurso do módulo é erro na montagem', () => {
    expect(() =>
      montarSecoes([{ id: 'm', requerRecurso: 'lotes', secoes: [secao('s', { requerRecurso: 'fotos' })] }]),
    ).toThrow('Seção "s" pede o recurso "fotos", e o módulo "m" pede "lotes"');
    expect(() =>
      montarAbas(
        [
          { id: 'base', secoes: [secao('produtos')] },
          { id: 'm', requerRecurso: 'lotes', secoes: [], abas: [aba('produtos', 'x', { requerRecurso: 'fotos' })] },
        ],
        [secao('produtos')],
      ),
    ).toThrow('Aba "produtos/x" pede o recurso "fotos", e o módulo "m" pede "lotes"');
  });

  it('a parte de interface tem a de dados do mesmo id, com o mesmo recurso', () => {
    const dados = [
      { id: 'vendas', dependeDe: [] },
      { id: 'lotes', dependeDe: ['vendas'], requerRecurso: 'lotes' },
    ];
    expect(conferirPartesDeUi(dados, [{ id: 'vendas' }, { id: 'lotes', requerRecurso: 'lotes' }])).toEqual([]);
    expect(
      conferirPartesDeUi(dados, [{ id: 'fantasma' }, { id: 'lotes' }, { id: 'vendas', requerRecurso: 'fotos' }]),
    ).toEqual([
      'fantasma: parte de interface sem a parte de dados',
      'lotes: a parte de interface pede o recurso "nenhum", e a de dados "lotes"',
      'vendas: a parte de interface pede o recurso "fotos", e a de dados "nenhum"',
    ]);
  });
});
