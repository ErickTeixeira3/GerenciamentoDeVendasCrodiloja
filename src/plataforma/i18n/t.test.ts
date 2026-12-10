import { describe, expect, it } from 'vitest';

import { CATALOGO_PT_BR } from './catalogo.pt-BR';
import { criarTradutor, preencher, t, temTexto } from './t';

describe('t() e catálogo (F4-T07.a)', () => {
  it('busca a chave e preenche os parâmetros; sem a chave, devolve a chave', () => {
    const tr = criarTradutor({ ola: 'Olá, {nome}! Você tem {n} itens.', fixo: 'Sem parâmetros' });
    expect(tr('ola', { nome: 'Ana', n: 3 })).toBe('Olá, Ana! Você tem 3 itens.');
    expect(tr('fixo')).toBe('Sem parâmetros');
    expect(tr('nao.existe')).toBe('nao.existe');
    expect(tr('toString')).toBe('toString');
  });

  it('um parâmetro que não veio fica como está', () => {
    expect(preencher('Oi, {nome} e {outro}', { nome: 'Bia' })).toBe('Oi, Bia e {outro}');
    expect(preencher('Oi, {nome}')).toBe('Oi, {nome}');
  });

  it('o catálogo pt-BR: textos não vazios e o t() padrão o usa', () => {
    for (const [chave, texto] of Object.entries(CATALOGO_PT_BR)) {
      expect(texto.trim() === '' ? chave : 'ok').toBe('ok');
      expect(t(chave)).toBe(texto);
    }
    expect(temTexto('erro.acesso.negado')).toBe(true);
    expect(temTexto('erro.nao.existe')).toBe(false);
  });
});
