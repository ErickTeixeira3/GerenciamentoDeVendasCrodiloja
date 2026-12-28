import { describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarRegistro } from '@plataforma/registros/registro';
import { criarElosDePrecoV1, resolverPrecoUnitario, type EloDePreco, type ItemPrecificavel } from './cadeiaDePreco';
import { resolverRegraAtiva, type RegraDePreco } from './regra';
import { REGISTROS } from '../../../../tests/suporte/registros';

const regra = (extra: Partial<RegraDePreco> = {}): RegraDePreco => ({
  id: 'r1',
  origemId: 'feira',
  origemNome: 'Feira',
  ativo: true,
  comissao: null,
  descontoPadrao: null,
  precosPorProduto: {},
  precosPorColecao: {},
  precosPorCategoria: {},
  ...extra,
});

const item: ItemPrecificavel = {
  produtoId: 'p1',
  precoTabelaCentavos: centavos(1000),
  categoriaId: 'cat',
  colecaoId: 'col',
};

describe('resolverRegraAtiva (PDVVEN-09, M4)', () => {
  const regras = [
    regra({ id: 'inativa', ativo: false }),
    regra({ id: 'a' }),
    regra({ id: 'b' }),
    regra({ id: 'outra', origemId: 'x' }),
  ];

  it('o PDV usa a primeira ativa da origem', () => {
    expect(resolverRegraAtiva(regras, 'feira')?.id).toBe('a');
  });

  it('sem origem ou sem regra ativa → null', () => {
    expect(resolverRegraAtiva(regras, null)).toBeNull();
    expect(resolverRegraAtiva(regras, '')).toBeNull();
    expect(resolverRegraAtiva(regras, 'nenhuma')).toBeNull();
  });
});

describe('resolverPrecoUnitario (PDVVEN-10)', () => {
  const comTudo = regra({
    precosPorProduto: { p1: centavos(700) },
    precosPorColecao: { col: centavos(800) },
    precosPorCategoria: { cat: centavos(900) },
  });

  it('produto > coleção > categoria > tabela', () => {
    expect(resolverPrecoUnitario(item, comTudo, REGISTROS.elosDePreco)).toEqual({
      precoUnitarioCentavos: 700,
      precoTabelaCentavos: 1000,
      origemPreco: 'REGRA_PRODUTO',
      regraId: 'r1',
      regraNome: 'Feira',
    });
    expect(resolverPrecoUnitario({ ...item, produtoId: 'p2' }, comTudo, REGISTROS.elosDePreco).origemPreco).toBe(
      'REGRA_COLECAO',
    );
    expect(
      resolverPrecoUnitario({ ...item, produtoId: 'p2', colecaoId: null }, comTudo, REGISTROS.elosDePreco)
        .precoUnitarioCentavos,
    ).toBe(900);
    expect(
      resolverPrecoUnitario(
        { ...item, produtoId: 'p2', colecaoId: null, categoriaId: null },
        comTudo,
        REGISTROS.elosDePreco,
      ),
    ).toEqual({
      precoUnitarioCentavos: 1000,
      precoTabelaCentavos: 1000,
      origemPreco: 'TABELA',
      regraId: null,
      regraNome: null,
    });
  });

  it('preço 0 na regra vale; regra sem id grava null; regra inativa ou ausente → tabela', () => {
    expect(
      resolverPrecoUnitario(item, regra({ id: '', precosPorProduto: { p1: centavos(0) } }), REGISTROS.elosDePreco),
    ).toMatchObject({
      precoUnitarioCentavos: 0,
      regraId: null,
    });
    expect(resolverPrecoUnitario(item, { ...comTudo, ativo: false }, REGISTROS.elosDePreco).origemPreco).toBe('TABELA');
    expect(resolverPrecoUnitario(item, null, REGISTROS.elosDePreco).origemPreco).toBe('TABELA');
  });

  it('um elo novo entra pelo registro, sem mudar os outros (plano §4.8)', () => {
    const elos = criarElosDePrecoV1().registrar('atacado', {
      prioridade: 5,
      resolver: (i) => (i.produtoId === 'p1' ? { preco: centavos(500), origem: 'MANUAL' } : null),
    });
    expect(resolverPrecoUnitario(item, comTudo, elos).precoUnitarioCentavos).toBe(500);
    expect(resolverPrecoUnitario({ ...item, produtoId: 'p2' }, comTudo, elos).origemPreco).toBe('REGRA_COLECAO');
    const vazio = criarRegistro<EloDePreco>('vazio');
    expect(resolverPrecoUnitario(item, comTudo, vazio).origemPreco).toBe('TABELA');
  });
});
