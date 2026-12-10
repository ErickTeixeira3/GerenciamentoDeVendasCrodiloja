import { describe, expect, it } from 'vitest';

import {
  abaDaSecao,
  abaInternaDaSub,
  caminhoDaSecao,
  destinoDaRota,
  lerRota,
  secaoDaAba,
  subDaAbaInterna,
} from './rotas';

const LOJA = { empresaId: 'crodiloja', lojaId: 'principal' };

describe('rotas (F4-T02)', () => {
  it('monta e lê os caminhos da loja, do login e da escolha', () => {
    expect(caminhoDaSecao(LOJA, 'vendas')).toBe('/e/crodiloja/l/principal/vendas');
    expect(caminhoDaSecao({ empresaId: 'a b', lojaId: 'c/d' }, 'pdv')).toBe('/e/a%20b/l/c%2Fd/pdv');
    expect(lerRota('/e/a%20b/l/c%2Fd/pdv')).toEqual({
      tipo: 'loja',
      empresaId: 'a b',
      lojaId: 'c/d',
      secao: 'pdv',
      sub: null,
    });
    expect(lerRota('/e/crodiloja/l/principal/precos/')).toMatchObject({ secao: 'precos' });
    expect(lerRota('/e/crodiloja/l/principal/xyz')).toMatchObject({ tipo: 'loja', secao: null });
    expect(lerRota('/e/crodiloja/l/principal')).toMatchObject({ tipo: 'loja', secao: null });
    expect(lerRota('/login')).toEqual({ tipo: 'login' });
    expect(lerRota('/escolher')).toEqual({ tipo: 'escolher' });
    expect(lerRota('/')).toEqual({ tipo: 'outra' });
    expect(lerRota('/e/crodiloja')).toEqual({ tipo: 'outra' });
    expect(lerRota('/e/%E0/l/x/pdv')).toEqual({ tipo: 'outra' });
  });

  it('as abas antigas e as seções: regras é precos', () => {
    expect(abaDaSecao('precos')).toBe('regras');
    expect(secaoDaAba('regras')).toBe('precos');
    expect(secaoDaAba('vendas')).toBe('vendas');
    expect(secaoDaAba('desconhecida')).toBe('pdv');
  });

  it('sem conta, tudo leva ao login; com a sessão, ao PDV da loja da sessão quando a rota não serve', () => {
    expect(destinoDaRota(lerRota('/e/crodiloja/l/principal/vendas'), false, null)).toBe('/login');
    expect(destinoDaRota(lerRota('/login'), false, null)).toBeNull();
    expect(destinoDaRota(lerRota('/login'), true, null)).toBeNull();
    for (const caminho of [
      '/login',
      '/',
      '/escolher',
      '/qualquer',
      '/e/outra/l/principal/pdv',
      '/e/crodiloja/l/principal/x',
    ]) {
      expect(destinoDaRota(lerRota(caminho), true, LOJA)).toBe('/e/crodiloja/l/principal/pdv');
    }
    expect(destinoDaRota(lerRota('/e/crodiloja/l/principal/vendas'), true, LOJA)).toBeNull();
  });

  it('sub-rotas das abas internas de Produtos e Preços (F4-T02.c)', () => {
    expect(caminhoDaSecao(LOJA, 'produtos', 'estoque')).toBe('/e/crodiloja/l/principal/produtos/estoque');
    expect(caminhoDaSecao(LOJA, 'produtos', 'xyz')).toBe('/e/crodiloja/l/principal/produtos');
    expect(caminhoDaSecao(LOJA, 'vendas', 'estoque')).toBe('/e/crodiloja/l/principal/vendas');
    expect(lerRota('/e/crodiloja/l/principal/precos/promocoes')).toMatchObject({ secao: 'precos', sub: 'promocoes' });
    expect(lerRota('/e/crodiloja/l/principal/precos/estoque')).toMatchObject({ secao: 'precos', sub: null });
    expect(lerRota('/e/crodiloja/l/principal/x/estoque')).toMatchObject({ secao: null, sub: null });
    expect(lerRota('/e/crodiloja/l/principal/produtos/toString')).toMatchObject({ sub: null });
    expect(abaInternaDaSub('produtos', 'lista')).toBe('produtos');
    expect(abaInternaDaSub('produtos', null)).toBe('produtos');
    expect(abaInternaDaSub('precos', 'nada')).toBe('origens');
    expect(abaInternaDaSub('vendas', 'lista')).toBeUndefined();
    expect(subDaAbaInterna('produtos', 'produtos')).toBe('lista');
    expect(subDaAbaInterna('precos', 'pagamentos')).toBe('pagamentos');
    expect(subDaAbaInterna('vendas', 'x')).toBeUndefined();
    expect(destinoDaRota(lerRota('/e/crodiloja/l/principal/produtos/estoque'), true, LOJA)).toBeNull();
  });
});
