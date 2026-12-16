import { describe, expect, it } from 'vitest';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarRegistro } from '@plataforma/registros/registro';
import { criarElosDePrecoV1, resolverPrecoUnitario, type EloDePreco, type ItemPrecificavel } from './cadeiaDePreco';
import { itemPrecificavelDeProdutoV1, origemPrecoV1, regraDeDocumentoV2, regraDeLegado } from './legado';
import { resolverRegraAtiva, resolverRegraAtivaPelaUltima, type RegraDePreco } from './regra';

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

  it('o PDV usa a primeira ativa da origem; a VendasList, a última', () => {
    expect(resolverRegraAtiva(regras, 'feira')?.id).toBe('a');
    expect(resolverRegraAtivaPelaUltima(regras, 'feira')?.id).toBe('b');
  });

  it('sem origem ou sem regra ativa → null', () => {
    expect(resolverRegraAtiva(regras, null)).toBeNull();
    expect(resolverRegraAtivaPelaUltima(regras, '')).toBeNull();
    expect(resolverRegraAtiva(regras, 'nenhuma')).toBeNull();
    expect(resolverRegraAtivaPelaUltima(regras, 'nenhuma')).toBeNull();
  });
});

describe('resolverPrecoUnitario (PDVVEN-10)', () => {
  const comTudo = regra({
    precosPorProduto: { p1: centavos(700) },
    precosPorColecao: { col: centavos(800) },
    precosPorCategoria: { cat: centavos(900) },
  });

  it('produto > coleção > categoria > tabela', () => {
    expect(resolverPrecoUnitario(item, comTudo)).toEqual({
      precoUnitarioCentavos: 700,
      precoTabelaCentavos: 1000,
      origemPreco: 'REGRA_PRODUTO',
      regraId: 'r1',
      regraNome: 'Feira',
    });
    expect(resolverPrecoUnitario({ ...item, produtoId: 'p2' }, comTudo).origemPreco).toBe('REGRA_COLECAO');
    expect(resolverPrecoUnitario({ ...item, produtoId: 'p2', colecaoId: null }, comTudo).precoUnitarioCentavos).toBe(
      900,
    );
    expect(resolverPrecoUnitario({ ...item, produtoId: 'p2', colecaoId: null, categoriaId: null }, comTudo)).toEqual({
      precoUnitarioCentavos: 1000,
      precoTabelaCentavos: 1000,
      origemPreco: 'TABELA',
      regraId: null,
      regraNome: null,
    });
  });

  it('preço 0 na regra vale; regra sem id grava null; regra inativa ou ausente → tabela', () => {
    expect(resolverPrecoUnitario(item, regra({ id: '', precosPorProduto: { p1: centavos(0) } }))).toMatchObject({
      precoUnitarioCentavos: 0,
      regraId: null,
    });
    expect(resolverPrecoUnitario(item, { ...comTudo, ativo: false }).origemPreco).toBe('TABELA');
    expect(resolverPrecoUnitario(item, null).origemPreco).toBe('TABELA');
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

describe('formato de hoje', () => {
  it('regraDeLegado: ids, nome, ativo, ajustes > 0 e preços aceitos como no service', () => {
    const r = regraDeLegado({
      id: 'r9',
      eventoId: 'ev',
      origemNome: '',
      ativo: null,
      comissaoPadrao: { tipo: 'pct', valor: 10 },
      descontoPadrao: { tipo: 'val', valor: 0 },
      precosPorProduto: { a: 12.5, b: null, c: 'x', d: -1, e: undefined, f: '3,5' },
      precosPorColecao: null,
    });
    expect(r).toEqual({
      id: 'r9',
      origemId: 'ev',
      origemNome: null,
      ativo: true,
      comissao: { modo: 'percentual', bp: 1000 },
      descontoPadrao: null,
      precosPorProduto: { a: 1250, b: 0 },
      precosPorColecao: {},
      precosPorCategoria: {},
    });
    expect(regraDeLegado({ origemId: 'o', eventoId: 'ev', origemNome: 'O', ativo: false })).toMatchObject({
      id: '',
      origemId: 'o',
      origemNome: 'O',
      ativo: false,
      comissao: null,
    });
    expect(regraDeLegado({}).origemId).toBe('');
  });

  it('origemPreco como é gravado hoje', () => {
    expect(origemPrecoV1('TABELA')).toBe('TABELA_PADRAO');
    expect(origemPrecoV1('REGRA_PRODUTO')).toBe('REGRA_ORIGEM_PRODUTO');
    expect(origemPrecoV1('REGRA_COLECAO')).toBe('REGRA_ORIGEM_COLECAO');
    expect(origemPrecoV1('REGRA_CATEGORIA')).toBe('REGRA_ORIGEM_CATEGORIA');
    expect(origemPrecoV1('MANUAL')).toBe('EDICAO_MANUAL');
  });
});

describe('itemPrecificavelDeProdutoV1', () => {
  it('converte o produto de hoje', () => {
    expect(itemPrecificavelDeProdutoV1({ id: 'p', preco: '12.5', categoriaId: '', colecaoId: 'c' })).toEqual({
      produtoId: 'p',
      precoTabelaCentavos: 1250,
      categoriaId: null,
      colecaoId: 'c',
    });
    expect(itemPrecificavelDeProdutoV1({ categoriaId: 'k' })).toEqual({
      produtoId: '',
      precoTabelaCentavos: 0,
      categoriaId: 'k',
      colecaoId: null,
    });
  });

  it('regraDeDocumentoV2 converte documento v2 em centavos e bp', () => {
    expect(
      regraDeDocumentoV2('o1', {
        ativo: true,
        comissao: { modo: 'percentual', bp: 500 },
        descontoPadrao: { modo: 'valor', centavos: 300 },
        precosPorProdutoCentavos: { p1: 800, bad: -1, ignored: null },
        precosPorColecaoCentavos: { k1: 900 },
        precosPorCategoriaCentavos: null,
      }),
    ).toEqual({
      id: 'o1',
      origemId: 'o1',
      origemNome: null,
      ativo: true,
      comissao: { modo: 'percentual', bp: 500 },
      descontoPadrao: { modo: 'valor', centavos: 300 },
      precosPorProduto: { p1: 800 },
      precosPorColecao: { k1: 900 },
      precosPorCategoria: {},
    });
    expect(
      regraDeDocumentoV2('o2', {
        ativo: false,
        comissao: { modo: 'outro', bp: 0 },
        descontoPadrao: { modo: 'valor', centavos: 0 },
      }),
    ).toMatchObject({
      ativo: false,
      comissao: null,
      descontoPadrao: null,
    });
  });
});
