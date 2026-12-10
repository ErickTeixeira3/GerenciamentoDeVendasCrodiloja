import { describe, expect, it } from 'vitest';

import { criarCarrinhoDaSessao, ehRascunhoDoCarrinho, RASCUNHO_VAZIO } from './carrinho';
import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import type { ItemDoCarrinho } from '../dominio/checkout/carrinho';

const ITEM: ItemDoCarrinho = {
  produtoId: 'p1',
  nome: 'Botton',
  quantidade: 2,
  preco: {
    precoUnitarioCentavos: centavos(1000),
    precoTabelaCentavos: centavos(1000),
    origemPreco: 'TABELA',
    regraId: null,
    regraNome: null,
  },
  precoCustoCentavos: centavos(400),
  categoriaId: 'c1',
  colecaoId: null,
};

const sessao = (uid: string) => ({ uid, empresaId: 'crodiloja', lojaId: 'principal' });

describe('rascunho do carrinho (D-24)', () => {
  it('começa vazio; cada mudança é guardada na chave da sessão e volta numa sessão nova', () => {
    const base = criarArmazenamentoEmMemoria();
    const carrinho = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1')));
    expect(carrinho.getState()).toEqual(RASCUNHO_VAZIO);
    carrinho.alterar('itens', (itens) => [...itens, ITEM]);
    carrinho.alterar('formaDePagamento', 'credito');
    carrinho.alterar('observacao', 'troca');
    expect(base.chaves()).toEqual(['pdv:u1:crodiloja:principal:carrinho']);

    const depois = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1')));
    expect(depois.getState()).toEqual({
      ...RASCUNHO_VAZIO,
      itens: [ITEM],
      formaDePagamento: 'credito',
      observacao: 'troca',
    });
  });

  it('outra conta no aparelho tem o próprio rascunho', () => {
    const base = criarArmazenamentoEmMemoria();
    criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1'))).alterar('itens', [ITEM]);
    expect(criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u2'))).getState().itens).toEqual([]);
  });

  it('o mesmo valor não regrava; um rascunho inválido é descartado', () => {
    const base = criarArmazenamentoEmMemoria();
    const carrinho = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1')));
    carrinho.alterar('observacao', '');
    expect(base.chaves()).toEqual([]);
    base.gravar('pdv:u1:crodiloja:principal:carrinho', JSON.stringify({ ...RASCUNHO_VAZIO, versao: 2 }));
    expect(criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1'))).getState()).toEqual(RASCUNHO_VAZIO);
  });

  it('a validação recusa itens e campos fora do formato', () => {
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [ITEM] })).toBe(true);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [{ ...ITEM, quantidade: 0 }] })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [{ ...ITEM, preco: null }] })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [{ ...ITEM, precoCustoCentavos: 1.5 }] })).toBe(false);
    const percentual = { ...RASCUNHO_VAZIO.campo, entrada: { modo: 'percentual', bp: 1000 }, modo: 'MANUAL' };
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, campo: percentual })).toBe(true);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, campo: { ...percentual, modo: 'OUTRO' } })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, campo: { ...percentual, entrada: { modo: 'x' } } })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, observacao: 3 })).toBe(false);
    expect(ehRascunhoDoCarrinho([])).toBe(false);
    expect(ehRascunhoDoCarrinho(null)).toBe(false);
  });
});
