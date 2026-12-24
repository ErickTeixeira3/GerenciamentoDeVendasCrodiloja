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
const geradorDeIds = () => {
  let n = 0;
  return () => `venda-${++n}`;
};
const carrinhoDe = (base: ReturnType<typeof criarArmazenamentoEmMemoria>, uid = 'u1', novoId = geradorDeIds()) =>
  criarCarrinhoDaSessao(criarArmazenamentoDaSessao(base, sessao(uid)), novoId);
const CHAVE = 'pdv:u1:crodiloja:principal:carrinho';

describe('rascunho do carrinho (D-24, F7-T02)', () => {
  it('começa vazio; cada mudança é guardada na chave da sessão e volta numa sessão nova', () => {
    const base = criarArmazenamentoEmMemoria();
    const carrinho = carrinhoDe(base);
    expect(carrinho.getState()).toEqual(RASCUNHO_VAZIO);
    carrinho.alterar('itens', (itens) => [...itens, ITEM]);
    carrinho.alterar('formaDePagamento', 'credito');
    carrinho.alterar('observacao', 'troca');
    carrinho.alterar('descontoManual', { modo: 'percentual', bp: bp(1000) });
    carrinho.alterar('descontosDesligados', ['forma:pix']);
    expect(base.chaves()).toEqual([CHAVE]);

    const depois = carrinhoDe(base);
    expect(depois.getState()).toEqual({
      ...RASCUNHO_VAZIO,
      itens: [ITEM],
      formaDePagamento: 'credito',
      observacao: 'troca',
      descontoManual: { modo: 'percentual', bp: bp(1000) },
      descontosDesligados: ['forma:pix'],
      vendaId: 'venda-1',
    });
  });

  it('outra conta no aparelho tem o próprio rascunho', () => {
    const base = criarArmazenamentoEmMemoria();
    criarArmazenamentoEmMemoria();
    carrinhoDe(base).alterar('itens', [ITEM]);
    expect(carrinhoDe(base, 'u2').getState().itens).toEqual([]);
  });

  it('o mesmo valor não regrava; um rascunho v1 ou inválido é descartado', () => {
    const base = criarArmazenamentoEmMemoria();
    const carrinho = carrinhoDe(base);
    carrinho.alterar('observacao', '');
    expect(base.chaves()).toEqual([]);
    base.gravar(CHAVE, JSON.stringify({ ...RASCUNHO_VAZIO, versao: 1 }));
    expect(carrinhoDe(base).getState()).toEqual(RASCUNHO_VAZIO);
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
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, itens: [ITEM], vendaId: 'v1' })).toBe(true);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, vendaId: '' })).toBe(false);
    expect(ehRascunhoDoCarrinho({ ...RASCUNHO_VAZIO, vendaId: 7 })).toBe(false);
    expect(ehRascunhoDoCarrinho([])).toBe(false);
    expect(ehRascunhoDoCarrinho(null)).toBe(false);
  });
});

describe('id da venda no rascunho (AF-27, F13-T05)', () => {
  it('nasce com o 1º item, fica enquanto houver itens e sai quando o carrinho esvazia', () => {
    const carrinho = carrinhoDe(criarArmazenamentoEmMemoria());
    carrinho.alterar('observacao', 'troca');
    expect(carrinho.getState().vendaId).toBeUndefined();
    carrinho.alterar('itens', [ITEM]);
    expect(carrinho.getState().vendaId).toBe('venda-1');
    carrinho.alterar('itens', (itens) => [...itens, { ...ITEM, produtoId: 'p2' }]);
    carrinho.alterar('formaDePagamento', 'credito');
    expect(carrinho.getState().vendaId).toBe('venda-1');
    carrinho.alterar('itens', []);
    expect(carrinho.getState()).not.toHaveProperty('vendaId');
    carrinho.alterar('itens', [ITEM]);
    expect(carrinho.getState().vendaId).toBe('venda-2');
  });

  it('encerrar a venda tira o id; os itens que sobrarem ganham um id novo', () => {
    const carrinho = carrinhoDe(criarArmazenamentoEmMemoria());
    carrinho.alterar('itens', [ITEM]);
    carrinho.encerrarVenda();
    expect(carrinho.getState().vendaId).toBe('venda-2');
    carrinho.alterar('itens', []);
    carrinho.encerrarVenda();
    expect(carrinho.getState()).toEqual(RASCUNHO_VAZIO);
  });

  it('restaurar um rascunho mantém o id da venda dele (a venda recusada é a mesma)', () => {
    const carrinho = carrinhoDe(criarArmazenamentoEmMemoria());
    carrinho.restaurar({ ...RASCUNHO_VAZIO, itens: [ITEM], observacao: 'recusada', vendaId: 'antiga' });
    expect(carrinho.getState()).toMatchObject({ observacao: 'recusada', vendaId: 'antiga' });
    carrinho.restaurar({ ...RASCUNHO_VAZIO, itens: [ITEM] });
    expect(carrinho.getState().vendaId).toBe('venda-1');
    carrinho.restaurar({ ...RASCUNHO_VAZIO, vendaId: 'sem-itens' });
    expect(carrinho.getState()).toEqual(RASCUNHO_VAZIO);
  });

  it('um rascunho guardado sem id e com itens (v2.0.2) ganha o id ao ser lido e é regravado', () => {
    const base = criarArmazenamentoEmMemoria();
    base.gravar(CHAVE, JSON.stringify({ ...RASCUNHO_VAZIO, itens: [ITEM] }));
    expect(carrinhoDe(base).getState().vendaId).toBe('venda-1');
    expect(JSON.parse(base.ler(CHAVE) ?? '{}')).toMatchObject({ vendaId: 'venda-1' });
    expect(carrinhoDe(base, 'u1', () => 'outro').getState().vendaId).toBe('venda-1');
  });
});
