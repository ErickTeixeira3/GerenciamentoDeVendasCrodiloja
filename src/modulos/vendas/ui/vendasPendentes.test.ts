import { describe, expect, it } from 'vitest';

import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { centavos } from '@plataforma/dominio/dinheiro';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import { criarCarrinhoDaSessao, DESCONTO_MANUAL_ZERADO, type RascunhoDoCarrinho } from './carrinho';
import { criarStoreDeVendasPendentes, restaurarRascunhoNoCarrinho } from './vendasPendentes';

const rascunhoBase: RascunhoDoCarrinho = {
  versao: 2,
  itens: [
    {
      produtoId: 'p1',
      nome: 'Botton',
      quantidade: 2,
      precoCustoCentavos: centavos(400),
      categoriaId: 'c1',
      colecaoId: null,
      preco: {
        precoUnitarioCentavos: centavos(1000),
        precoTabelaCentavos: centavos(1000),
        origemPreco: 'TABELA',
        regraId: null,
        regraNome: null,
      },
    },
  ],
  formaDePagamento: 'pix',
  observacao: 'sem troca',
  descontoManual: DESCONTO_MANUAL_ZERADO,
  descontosDesligados: [],
};

describe('vendasPendentes (F9-T05)', () => {
  it('adiciona, confirma, rejeita com código de erro, persiste no armazenamento e restaura no carrinho', () => {
    const memoria = criarArmazenamentoEmMemoria();
    const escopo = { uid: 'u1', empresaId: 'emp1', lojaId: 'l1' };
    const arm = criarArmazenamentoDaSessao(memoria, escopo);
    const store = criarStoreDeVendasPendentes(arm);

    store.adicionarPendente({
      id: 'v1',
      rascunho: rascunhoBase,
      totalCentavos: centavos(2000),
      criadaEmMs: 1000,
    });
    store.adicionarPendente({
      id: 'v2',
      rascunho: rascunhoBase,
      totalCentavos: centavos(2000),
      criadaEmMs: 2000,
    });
    expect(store.getState().pendentes).toHaveLength(2);

    store.confirmarPendente('v1');
    expect(store.getState().pendentes.map((p) => p.id)).toEqual(['v2']);

    store.rejeitarPendente('v2', 'acesso.negado');
    expect(store.getState().pendentes).toEqual([]);
    expect(store.getState().rejeitadas).toHaveLength(1);
    expect(store.getState().rejeitadas[0]?.codigoErro).toBe('acesso.negado');

    // Recarregamento preserva estado no armazenamento por conta/empresa/loja.
    const recarregada = criarStoreDeVendasPendentes(criarArmazenamentoDaSessao(memoria, escopo));
    expect(recarregada.getState().rejeitadas).toHaveLength(1);

    const carrinho = criarCarrinhoDaSessao(arm);
    restaurarRascunhoNoCarrinho(carrinho, recarregada.getState().rejeitadas[0]!.rascunho);
    expect(carrinho.getState().itens).toHaveLength(1);
    expect(carrinho.getState().observacao).toBe('sem troca');

    recarregada.removerRejeitada('v2');
    expect(recarregada.getState().rejeitadas).toEqual([]);
  });
});
