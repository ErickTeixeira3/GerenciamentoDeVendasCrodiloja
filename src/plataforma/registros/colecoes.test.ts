import { describe, expect, it } from 'vitest';
import { chaveDaColecao, conferirColecoes, criarRegistroDeColecoes, declararColecao } from './colecoes';

const vendas = declararColecao('loja', 'Vendas', { dono: 'vendas' });
const formas = declararColecao('loja', 'Configuracoes', { dono: 'pagamentos', documento: 'formasPagamento' });

describe('declaração de coleções (D-73)', () => {
  it('chave escopo/Nome, ou escopo/Nome/documento na declaração por documento', () => {
    expect(chaveDaColecao(vendas)).toBe('loja/Vendas');
    expect(chaveDaColecao(formas)).toBe('loja/Configuracoes/formasPagamento');
  });

  it('aponta nome fora do PascalCase, nomeNaRaiz inválido, dono e documento vazios e repetição', () => {
    expect(
      conferirColecoes([
        declararColecao('empresa', 'produtos', { dono: 'catalogo' }),
        declararColecao('loja', 'Origens', { dono: 'origens', nomeNaRaiz: 'eventos' }),
        declararColecao('loja', 'Vendas', { dono: '' }),
        declararColecao('loja', 'Configuracoes', { dono: 'x', documento: '' }),
        vendas,
      ]),
    ).toEqual([
      'empresa/produtos: nome fora do PascalCase',
      'loja/Origens: nomeNaRaiz inválido',
      'loja/Vendas: sem dono',
      'loja/Configuracoes: documento vazio',
      'loja/Vendas: declarada mais de uma vez',
    ]);
  });

  it('o registro sai congelado e recusa declarações com problema', () => {
    const registro = criarRegistroDeColecoes([vendas, formas]);
    expect(registro.congelado).toBe(true);
    expect(registro.chaves()).toEqual(['loja/Vendas', 'loja/Configuracoes/formasPagamento']);
    expect(() => criarRegistroDeColecoes([vendas, vendas])).toThrow('loja/Vendas: declarada mais de uma vez');
  });
});
