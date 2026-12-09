// Caminhos e comparação de documentos da API REST (F0-T03, R-0017).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  caminhoNaUrl,
  caminhoRelativo,
  colecaoDe,
  idParaExibir,
  jsonCanonico,
  mesmosCampos,
  nomeNoProjeto,
} from './documentos.mjs';

/** Cópia com as chaves de todos os objetos em ordem inversa. */
function inverterChaves(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(inverterChaves);
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(
      Object.entries(valor)
        .reverse()
        .map(([chave, v]) => [chave, inverterChaves(v)]),
    );
  }
  return valor;
}

describe('caminhos', () => {
  it('caminhoRelativo tira o prefixo do projeto, inclusive em subcoleções', () => {
    expect(caminhoRelativo(nomeNoProjeto('demo-x', 'Produtos/a/Itens/b'))).toBe('Produtos/a/Itens/b');
    expect(() => caminhoRelativo('Produtos/a')).toThrow('Nome de documento inesperado: Produtos/a');
  });

  it('caminhoNaUrl codifica cada segmento e mantém as barras', () => {
    expect(caminhoNaUrl('Col/a b/Sub/c:d')).toBe('Col/a%20b/Sub/c%3Ad');
  });

  it('colecaoDe devolve o caminho da coleção', () => {
    expect(colecaoDe('Produtos/abc')).toBe('Produtos');
    expect(colecaoDe('Vendas/v1/Itens/i1')).toBe('Vendas/v1/Itens');
  });

  it('idParaExibir mascara ids que parecem e-mail', () => {
    expect(idParaExibir('Usuarios/fulano@exemplo.com')).toBe('ful…');
    expect(idParaExibir('Produtos/abc')).toBe('abc');
  });
});

describe('jsonCanonico e mesmosCampos', () => {
  it('a ordem das chaves não muda o resultado', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (valor) => {
        expect(jsonCanonico(inverterChaves(valor))).toBe(jsonCanonico(valor));
      }),
    );
  });

  it('representa o mesmo valor que o JSON comum', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (valor) => {
        expect(JSON.parse(jsonCanonico(valor))).toStrictEqual(JSON.parse(JSON.stringify(valor)));
      }),
    );
  });

  it('mesmosCampos compara valores, não a ordem, e trata "sem campos" como vazio', () => {
    expect(mesmosCampos({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })).toBe(true);
    expect(mesmosCampos({ a: { integerValue: '1' } }, { a: { integerValue: '2' } })).toBe(false);
    expect(mesmosCampos(undefined, {})).toBe(true);
    expect(mesmosCampos({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
  });
});
