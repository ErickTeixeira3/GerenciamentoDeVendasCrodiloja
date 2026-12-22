// F13-T01 (D-97): as coleções da sessão guardam as entidades, e as listas das telas de hoje são calculadas delas pelos
// conversores dos módulos donos, com as mesmas regras dos adaptadores que estavam na infra: só os ativos, a mesma
// ordem, os valores em reais e o que vem de dois módulos juntado (o estoque nos produtos, o nome da origem nas regras).
import { describe, expect, it } from 'vitest';

import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { erroApp } from '@plataforma/dominio/erros';
import { criarColecoesDaSessao } from './colecoesDaSessao';
import { criarListasDaTelaV1 } from './listasDaTelaV1';

const preparar = () => {
  const colecoes = criarColecoesDaSessao();
  return { colecoes, listas: criarListasDaTelaV1(colecoes) };
};

const completa = (lista: unknown) => (lista as { allWithDeleted: readonly { id: string }[] }).allWithDeleted;

const produto = (id: string, nome: string, extra: Record<string, unknown> = {}) => ({
  id,
  nome,
  precoCentavos: centavos(1250),
  categoriaId: 'c1',
  colecaoId: null,
  ativo: true,
  excluido: false,
  fotoUrl: null,
  temFoto: false,
  versao: 1,
  varianteIds: [id],
  custoCentavos: null,
  ...extra,
});

describe('listas da tela calculadas das coleções da sessão', () => {
  it('categorias e coleções: só as ativas, por nome (pt-BR, sem acento), e a lista completa à parte', () => {
    const { colecoes, listas } = preparar();
    colecoes.categorias.receber([
      { id: 'c2', nome: 'blusas', excluido: false },
      { id: 'c1', nome: 'Acessórios', excluido: false },
      { id: 'c3', nome: 'Antiga', excluido: true },
    ]);
    colecoes.colecoes.receber([]);
    expect(listas.categorias.getState().valor).toEqual([
      { id: 'c1', nome: 'Acessórios', excluido: false },
      { id: 'c2', nome: 'blusas', excluido: false },
    ]);
    expect(completa(listas.categorias.getState().valor).map((c) => c.id)).toEqual(['c1', 'c3', 'c2']);
    expect(listas.colecoes.getState()).toMatchObject({ carregada: true, valor: [] });
  });

  it('produtos: esperam os saldos; preço e custo em reais, estoque por depósito pelas variantes e o total', () => {
    const { colecoes, listas } = preparar();
    colecoes.produtos.receber([
      produto('p2', 'Pin', { custoCentavos: centavos(400), fotoUrl: 'data:x', temFoto: true, versao: 3 }),
      produto('p1', 'Botton', { categoriaId: null, varianteIds: ['p1-a', 'p1-b'] }),
      produto('p3', 'Velho', { excluido: true, versao: null }),
    ]);
    expect(listas.produtos.getState().carregada).toBe(false);
    colecoes.saldos.receber({ d1: { 'p1-a': 2, 'p1-b': 3, p2: 7 }, d2: { 'p1-b': 1 }, d3: {} });
    const [botton, pin] = listas.produtos.getState().valor;
    expect(botton).toEqual({
      id: 'p1',
      nome: 'Botton',
      preco: 12.5,
      precoCusto: 0,
      categoriaId: '',
      colecaoId: '',
      ativo: true,
      fotoUrl: '',
      temFoto: false,
      estoque: 6,
      estoquePorDeposito: { d1: 5, d2: 1 },
      excluido: false,
      versao: 1,
    });
    expect(pin).toMatchObject({ precoCusto: 4, fotoUrl: 'data:x', temFoto: true, estoque: 7, versao: 3 });
    expect(completa(listas.produtos.getState().valor)).toHaveLength(3);

    colecoes.saldos.receber({ d1: { p2: 1 } });
    expect(listas.produtos.getState().valor[1]).toMatchObject({ estoque: 1, estoquePorDeposito: { d1: 1 } });
  });

  it('depósitos: o padrão primeiro, depois por nome; origens por nome, com o depósito', () => {
    const { colecoes, listas } = preparar();
    colecoes.depositos.receber([
      { id: 'd1', nome: 'Feira', descricao: '', padrao: false, excluido: false },
      { id: 'd2', nome: 'Loja', descricao: 'Fundo', padrao: true, excluido: false },
      { id: 'd3', nome: 'Antigo', descricao: '', padrao: false, excluido: true },
      { id: 'd4', nome: 'bazar', descricao: '', padrao: false, excluido: false },
    ]);
    expect(listas.depositos.getState().valor.map((d) => [d.id, d['padrao']])).toEqual([
      ['d2', true],
      ['d4', false],
      ['d1', false],
    ]);
    expect(listas.depositos.getState().valor[0]).toEqual({
      id: 'd2',
      nome: 'Loja',
      descricao: 'Fundo',
      padrao: true,
      excluido: false,
    });
    colecoes.origens.receber([
      { id: 'o2', nome: 'Loja', depositoId: 'd2', excluido: false },
      { id: 'o1', nome: 'Feira', depositoId: null, excluido: false },
      { id: 'o3', nome: 'Antiga', depositoId: null, excluido: true },
    ]);
    expect(listas.origens.getState().valor).toEqual([
      { id: 'o1', nome: 'Feira', depositoId: null, excluido: false },
      { id: 'o2', nome: 'Loja', depositoId: 'd2', excluido: false },
    ]);
  });

  it('regras: esperam as origens; na ordem lida, com o nome da origem, ajustes de zero e preços em reais', () => {
    const { colecoes, listas } = preparar();
    const regra = {
      id: 'o1',
      origemId: 'o1',
      origemNome: null,
      nome: 'Regra - Feira',
      ativo: true,
      excluido: false,
      comissao: { modo: 'percentual' as const, bp: bp(1250) },
      descontoPadrao: { modo: 'valor' as const, centavos: centavos(0) },
      precosPorProduto: { p1: centavos(990) },
      precosPorColecao: {},
      precosPorCategoria: { c1: centavos(1250) },
    };
    colecoes.regras.receber([
      { ...regra, id: 'o9', origemId: 'o9', comissao: null, descontoPadrao: null },
      regra,
      { ...regra, id: 'o2', origemId: 'o2', excluido: true },
    ]);
    expect(listas.regras.getState().carregada).toBe(false);
    colecoes.origens.receber([{ id: 'o1', nome: 'Feira', depositoId: null, excluido: true }]);
    const [semOrigem, feira] = listas.regras.getState().valor;
    expect(semOrigem).toMatchObject({ id: 'o9', origemNome: '', comissaoPadrao: null, descontoPadrao: null });
    expect(feira).toEqual({
      id: 'o1',
      eventoId: 'o1',
      origemId: 'o1',
      eventoNome: 'Feira',
      origemNome: 'Feira',
      nome: 'Regra - Feira',
      nomeRegra: 'Regra - Feira',
      ativo: true,
      excluido: false,
      comissaoPadrao: { tipo: 'pct', valor: 12.5 },
      descontoPadrao: { tipo: 'val', valor: 0 },
      precosPorCategoria: { c1: 12.5 },
      precosPorColecao: {},
      precosPorProduto: { p1: 9.9 },
    });
    expect(completa(listas.regras.getState().valor)).toHaveLength(3);
  });

  it('promoções: as ativas primeiro, depois por nome; desconto da tela e o sentinela "todas"', () => {
    const { colecoes, listas } = preparar();
    const promocao = {
      id: 'x',
      nome: 'Leve 3',
      ativo: true,
      excluido: false,
      tipoAlvo: 'categoria',
      alvoIds: ['c1'],
      quantidadeMinima: 3,
      modoAplicacao: 'lote',
      desconto: { modo: 'percentual' as const, bp: bp(1000) },
      origemIds: null,
    };
    colecoes.promocoes.receber([
      { ...promocao, id: 'p1', nome: 'Zeta', ativo: false, ordem: 2 },
      { ...promocao, id: 'p2', nome: 'beta', origemIds: ['o1'], desconto: { modo: 'valor', centavos: centavos(500) } },
      { ...promocao, id: 'p3', nome: 'Alfa', ordem: 0 },
      { ...promocao, id: 'p4', nome: 'Antiga', excluido: true },
    ]);
    const lista = listas.promocoes.getState().valor;
    expect(lista.map((p) => p.id)).toEqual(['p3', 'p2', 'p1']);
    expect(lista[0]).toEqual({
      id: 'p3',
      nome: 'Alfa',
      ativo: true,
      tipoAlvo: 'categoria',
      alvoIds: ['c1'],
      quantidadeMinima: 3,
      modoAplicacao: 'lote',
      ordem: 0,
      excluido: false,
      tipoDesconto: 'pct',
      valorDesconto: 10,
      origemIds: ['todas'],
    });
    expect(lista[1]).toMatchObject({ tipoDesconto: 'val', valorDesconto: 5, origemIds: ['o1'] });
    expect(lista[1]).not.toHaveProperty('ordem');
  });

  it('formas: `{}` até chegar; sem documento, as 4 desligadas; com documento, só as gravadas, como a tela edita', () => {
    const { colecoes, listas } = preparar();
    expect(listas.formas.getState()).toEqual({ carregada: false, valor: {}, erro: null });
    colecoes.formas.receber(null);
    expect(listas.formas.getState().valor).toEqual({
      pix: { ativo: false, tipo: 'pct', valor: 0 },
      dinheiro: { ativo: false, tipo: 'pct', valor: 0 },
      debito: { ativo: false, tipo: 'pct', valor: 0 },
      credito: { ativo: false, tipo: 'pct', valor: 0 },
    });
    colecoes.formas.receber({
      pix: {
        habilitado: true,
        taxa: { ativo: false, ajuste: { modo: 'percentual', bp: bp(0) } },
        desconto: { ativo: true, ajuste: { modo: 'valor', centavos: centavos(250) } },
      },
    });
    expect(listas.formas.getState().valor).toEqual({
      pix: { taxa: { ativo: false, tipo: 'pct', valor: 0 }, desconto: { ativo: true, tipo: 'val', valor: 2.5 } },
    });
  });

  it('o erro de uma coleção chega à lista sem apagar o que ela já tinha (M8)', () => {
    const { colecoes, listas } = preparar();
    colecoes.origens.receber([{ id: 'o1', nome: 'Feira', depositoId: null, excluido: false }]);
    colecoes.regras.receber([]);
    const falha = erroApp('acesso.negado');
    colecoes.origens.falhar(falha);
    expect(listas.origens.getState()).toMatchObject({ carregada: true, erro: falha });
    expect(listas.origens.getState().valor).toHaveLength(1);
    expect(listas.regras.getState()).toMatchObject({ carregada: true, valor: [], erro: falha });
  });
});
