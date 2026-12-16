import { describe, expect, it } from 'vitest';

import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import type { ItemDoCarrinho } from '../dominio/checkout/carrinho';
import { criarCarrinhoDaSessao, ehRascunhoDoCarrinho, RASCUNHO_VAZIO } from './carrinho';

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

describe('rascunho do carrinho (D-24, F7-T02)', () => {
  it('começa vazio; cada mudança é guardada na chave da sessão e volta numa sessão nova', () => {
    const base = criarArmazenamentoEmMemoria();
    const carrinho = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1')));
    expect(carrinho.getState()).toEqual(RASCUNHO_VAZIO);
    carrinho.alterar('itens', (itens) => [...itens, ITEM]);
    carrinho.alterar('formaDePagamento', 'credito');
    carrinho.alterar('observacao', 'troca');
    carrinho.alterar('descontoManual', { modo: 'percentual', bp: bp(1000) });
    carrinho.alterar('descontosDesligados', ['forma:pix']);
    expect(base.chaves()).toEqual(['pdv:u1:crodiloja:principal:carrinho']);

    const depois = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1')));
    expect(depois.getState()).toEqual({
      ...RASCUNHO_VAZIO,
      itens: [ITEM],
      formaDePagamento: 'credito',
      observacao: 'troca',
      descontoManual: { modo: 'percentual', bp: bp(1000) },
      descontosDesligados: ['forma:pix'],
    });
  });

  it('outra conta no aparelho tem o próprio rascunho', () => {
    const base = criarArmazenamentoEmMemoria();
    criarArmazenamentoEmMemoria();
    criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1'))).alterar('itens', [ITEM]);
    expect(criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u2'))).getState().itens).toEqual([]);
  });

  it('o mesmo valor não regrava; um rascunho v1 ou inválido é descartado', () => {
    const base = criarArmazenamentoEmMemoria();
    const carrinho = criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1')));
    carrinho.alterar('observacao', '');
    expect(base.chaves()).toEqual([]);
    base.gravar('pdv:u1:crodiloja:principal:carrinho', JSON.stringify({ ...RASCUNHO_VAZIO, versao: 1 }));
    expect(criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao('u1'))).getState()).toEqual(RASCUNHO_VAZIO);
  });

  it('a validação recusa itens, descontos e desligados fora do formato', () => {
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [ITEM] })).toBe(true);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [{ ...ITEM, quantidade: 0 }] })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [{ ...ITEM, preco: null }] })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [{ ...ITEM, precoCustoCentavos: 1.5 }] })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, descontoManual: { modo: 'percentual', bp: 1000 } })).toBe(true);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, descontoManual: { modo: 'percentual', bp: -1 } })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, descontoManual: { modo: 'x' } })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, descontoManual: null })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, descontosDesligados: [123] })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, observacao: 3 })).toBe(false);
    expect(ehRascunhoDoCarrinho([])).toBe(false);
    expect(ehRascunhoDoCarrinho(null)).toBe(false);
  });
});
