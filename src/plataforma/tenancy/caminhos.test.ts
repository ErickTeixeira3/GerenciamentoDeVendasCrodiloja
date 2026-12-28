// Construtor de caminhos (F3-T08; aceite: o layout `empresas` tem testes de unidade dos caminhos). As declarações
// são as dos módulos de hoje, repetidas aqui porque a plataforma não importa `app/`; o teste de `app/modulos.ts`
// (tests/unidade/modulos.test.ts) confere as declarações reais.
import { describe, expect, it } from 'vitest';
import { criarRegistroDeColecoes, declararColecao } from '../registros/colecoes';
import { criarCaminhos, criarCaminhosDaEmpresa, type LayoutDeCaminhos } from './caminhos';

const RAIZ = { empresaId: 'crodiloja', lojaId: 'principal' };
const colecoes = criarRegistroDeColecoes([
  ...['Categorias', 'Colecoes', 'Produtos', 'Depositos', 'Promocoes'].map((nome) =>
    declararColecao('empresa', nome, { dono: 'teste' }),
  ),
  declararColecao('loja', 'Origens', { dono: 'teste', nomeNaRaiz: 'Eventos' }),
  declararColecao('loja', 'RegrasPreco', { dono: 'teste' }),
  declararColecao('loja', 'Vendas', { dono: 'teste' }),
  declararColecao('loja', 'Configuracoes', { dono: 'teste', documento: 'formasPagamento' }),
  declararColecao('empresa', 'Membros', { dono: 'plataforma' }),
  declararColecao('global', 'Sistema', { dono: 'plataforma' }),
]);
const layoutRaiz: LayoutDeCaminhos = { tipo: 'raiz', contextoDaRaiz: RAIZ };
const raiz = criarCaminhos(layoutRaiz, RAIZ, colecoes);
const empresas = criarCaminhos({ tipo: 'empresas' }, { empresaId: 'emp1', lojaId: 'loja2' }, colecoes);

describe('layout raiz (v1, até a F6)', () => {
  it.each([
    ['empresa/Categorias', 'Categorias'],
    ['empresa/Colecoes', 'Colecoes'],
    ['empresa/Produtos', 'Produtos'],
    ['empresa/Depositos', 'Depositos'],
    ['empresa/Promocoes', 'Promocoes'],
    ['loja/Origens', 'Eventos'],
    ['loja/RegrasPreco', 'RegrasPreco'],
    ['loja/Vendas', 'Vendas'],
    ['global/Sistema', 'Sistema'],
  ])('%s → %s', (chave, caminho) => {
    expect(raiz.colecao(chave)).toBe(caminho);
  });

  it('documentos, inclusive o declarado por documento', () => {
    expect(raiz.documento('loja/Vendas', 'v1')).toBe('Vendas/v1');
    expect(raiz.documento('loja/Origens', 'o1')).toBe('Eventos/o1');
    expect(raiz.documento('loja/Configuracoes/formasPagamento')).toBe('Configuracoes/formasPagamento');
    expect(raiz.layout).toBe('raiz');
    expect(raiz.contexto).toEqual(RAIZ);
  });

  it('recusa outro contexto: nada de outra empresa ou loja cai na raiz', () => {
    expect(() => criarCaminhos(layoutRaiz, { empresaId: 'outra', lojaId: 'principal' }, colecoes)).toThrow(
      'o layout raiz só atende crodiloja/principal, não outra/principal',
    );
    expect(() => criarCaminhos(layoutRaiz, { empresaId: 'crodiloja', lojaId: 'filial' }, colecoes)).toThrow(
      'não crodiloja/filial',
    );
  });
});

describe('layout empresas (v2, a partir da F6-T02)', () => {
  it.each([
    ['empresa/Produtos', 'Empresas/emp1/Produtos'],
    ['empresa/Depositos', 'Empresas/emp1/Depositos'],
    ['loja/Origens', 'Empresas/emp1/Lojas/loja2/Origens'],
    ['loja/Vendas', 'Empresas/emp1/Lojas/loja2/Vendas'],
    ['global/Sistema', 'Sistema'],
  ])('%s → %s', (chave, caminho) => {
    expect(empresas.colecao(chave)).toBe(caminho);
  });

  it('documentos com o contexto da sessão', () => {
    expect(empresas.documento('loja/Vendas', 'v1')).toBe('Empresas/emp1/Lojas/loja2/Vendas/v1');
    expect(empresas.documento('loja/Configuracoes/formasPagamento')).toBe(
      'Empresas/emp1/Lojas/loja2/Configuracoes/formasPagamento',
    );
  });

  it('Versoes/{versao} de uma entidade versionada (F6-T02.a, F7-T04)', () => {
    expect(empresas.versoes('empresa/Produtos', 'p1')).toBe('Empresas/emp1/Produtos/p1/Versoes');
    expect(empresas.versao('empresa/Produtos', 'p1', 3)).toBe('Empresas/emp1/Produtos/p1/Versoes/3');
    expect(raiz.versao('loja/RegrasPreco', 'r1', 1)).toBe('RegrasPreco/r1/Versoes/1');
    expect(() => empresas.versao('empresa/Produtos', 'p1', 0)).toThrow('versão inválida');
    expect(() => empresas.versao('empresa/Produtos', 'p1', 1.5)).toThrow('versão inválida');
  });

  it('collectionGroup só em empresa/Membros', () => {
    expect(empresas.grupoDeColecoes('empresa/Membros')).toBe('Membros');
    expect(() => empresas.grupoDeColecoes('loja/Vendas')).toThrow('collectionGroup só em empresa/Membros');
  });
});

describe('caminhos só da empresa, sem loja (F14-T02, AF-48)', () => {
  const daEmpresa = criarCaminhosDaEmpresa({ tipo: 'empresas' }, 'emp1', colecoes);

  it('coleções da empresa e globais, documentos e versões', () => {
    expect(daEmpresa.colecao('empresa/Produtos')).toBe('Empresas/emp1/Produtos');
    expect(daEmpresa.documento('empresa/Membros', 'u1')).toBe('Empresas/emp1/Membros/u1');
    expect(daEmpresa.versao('empresa/Produtos', 'p1', 2)).toBe('Empresas/emp1/Produtos/p1/Versoes/2');
    expect(daEmpresa.colecao('global/Sistema')).toBe('Sistema');
  });

  it('coleção de loja é recusada: nenhuma loja é inventada', () => {
    expect(() => daEmpresa.colecao('loja/Vendas')).toThrow('esta sessão não tem loja');
    expect(() => daEmpresa.documento('loja/Configuracoes/formasPagamento')).toThrow('esta sessão não tem loja');
  });

  it('no layout raiz, só a empresa da raiz; o id da empresa é conferido', () => {
    const naRaiz = criarCaminhosDaEmpresa(layoutRaiz, 'crodiloja', colecoes);
    expect(naRaiz.colecao('empresa/Produtos')).toBe('Produtos');
    expect(() => naRaiz.colecao('loja/Origens')).toThrow('esta sessão não tem loja');
    expect(() => criarCaminhosDaEmpresa(layoutRaiz, 'outra', colecoes)).toThrow('não outra/(sem loja)');
    expect(() => criarCaminhosDaEmpresa({ tipo: 'empresas' }, 'a/b', colecoes)).toThrow('empresaId inválido');
  });
});

describe('o que é recusado', () => {
  it('coleção não declarada', () => {
    expect(() => raiz.colecao('loja/Clientes')).toThrow('"loja/Clientes" não registrado');
  });

  it('uso errado da declaração por documento e documento sem id', () => {
    expect(() => raiz.colecao('loja/Configuracoes/formasPagamento')).toThrow('declarada por documento');
    expect(() => raiz.documento('loja/Configuracoes/formasPagamento', 'x')).toThrow('não recebe id');
    expect(() => raiz.documento('loja/Vendas')).toThrow('exige o id');
  });

  it.each(['', 'a/b', '..', '__x__'])('id inválido %j no documento e no contexto', (id) => {
    expect(() => raiz.documento('loja/Vendas', id)).toThrow('inválido');
    expect(() => criarCaminhos({ tipo: 'empresas' }, { empresaId: id, lojaId: 'l' }, colecoes)).toThrow('inválido');
  });
});
