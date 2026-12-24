// As promoções como a venda as usa (F13-T05; D-97, B): das entidades da sessão, sem o formato de tela v1. Os cenários
// são os do `promocoesParaTelaV1` + `promocaoDeLegado` que o PDV usava (o caso das promoções do
// `src/app/listasDaTelaV1.test.ts`, que saiu com a lista): só as não excluídas, as ativas primeiro e depois por nome, a
// `ordem` só quando gravada e "todas as origens" como `null`, sem o sentinela.
import { describe, expect, it } from 'vitest';

import { pct, promocaoDeTeste, reais } from '../../../../tests/suporte/entidades';
import { promocoesDaVenda } from './promocao';

describe('promocoesDaVenda', () => {
  it('as ativas primeiro, depois por nome (pt-BR, sem caixa); sem as excluídas', () => {
    const promocoes = promocoesDaVenda([
      { ...promocaoDeTeste('p1', { nome: 'Zeta', ativo: false }), ordem: 2 },
      promocaoDeTeste('p2', { nome: 'beta', origemIds: ['o1'], desconto: reais(5) }),
      { ...promocaoDeTeste('p3', { nome: 'Alfa' }), ordem: 0 },
      promocaoDeTeste('p4', { nome: 'Antiga', excluido: true }),
    ]);
    expect(promocoes.map((p) => p.id)).toEqual(['p3', 'p2', 'p1']);
    expect(promocoes[0]).toEqual({
      id: 'p3',
      nome: 'Alfa',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: ['c1'],
      quantidadeMinima: 3,
      modoAplicacao: 'lote',
      desconto: pct(10),
      origemIds: null,
      ordem: 0,
    });
    expect(promocoes[1]).toMatchObject({ desconto: reais(5), origemIds: ['o1'] });
    expect(promocoes[1]).not.toHaveProperty('ordem');
    expect(promocoes[0]).not.toHaveProperty('excluido');
  });

  it('origens vazias valem como todas (null), como o PDV lia', () => {
    const [promocao] = promocoesDaVenda([promocaoDeTeste('p1', { origemIds: [] })]);
    expect(promocao?.origemIds).toBeNull();
    expect(promocoesDaVenda([])).toEqual([]);
  });
});
