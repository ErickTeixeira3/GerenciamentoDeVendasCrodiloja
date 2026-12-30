import { describe, expect, it, vi } from 'vitest';

import { criarArmazenamentoDaSessao } from '@plataforma/aplicacao/armazenamentoLocal';
import { centavos } from '@plataforma/dominio/dinheiro';
import { erroApp, type ErroApp } from '@plataforma/dominio/erros';
import { criarArmazenamentoEmMemoria } from '@plataforma/infra/adaptadores';
import { filaDeConfirmacao } from '@plataforma/ui/confirmacao/confirmar';
import { criarCarrinhoDaSessao, DESCONTO_MANUAL_ZERADO, type RascunhoDoCarrinho } from './carrinho';
import {
  criarStoreDeVendasPendentes,
  reconciliarVendasPendentes,
  restaurarRascunhoNoCarrinho,
  restaurarVendaRecusada,
  VENDA_NAO_CONFIRMADA,
} from './vendasPendentes';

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
      rascunho: { ...rascunhoBase, vendaId: 'v2' },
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

    // A venda recusada volta com o id dela (F13-T05, AF-27): enviar de novo não cria outra.
    const carrinho = criarCarrinhoDaSessao(arm, () => 'nova');
    restaurarRascunhoNoCarrinho(carrinho, recarregada.getState().rejeitadas[0]!.rascunho);
    expect(carrinho.getState().itens).toHaveLength(1);
    expect(carrinho.getState().observacao).toBe('sem troca');
    expect(carrinho.getState().vendaId).toBe('v2');

    recarregada.removerRejeitada('v2');
    expect(recarregada.getState().rejeitadas).toEqual([]);
  });
});

describe('restaurarVendaRecusada (F15-T05.b, AF-68)', () => {
  function preparar(itensAtuais: RascunhoDoCarrinho['itens']) {
    const arm = criarArmazenamentoDaSessao(criarArmazenamentoEmMemoria(), {
      uid: 'u1',
      empresaId: 'emp1',
      lojaId: 'l1',
    });
    const carrinho = criarCarrinhoDaSessao(arm, () => 'nova');
    if (itensAtuais.length > 0) carrinho.alterar('itens', itensAtuais);
    const pendentes = criarStoreDeVendasPendentes(arm);
    pendentes.adicionarPendente({
      id: 'v2',
      rascunho: { ...rascunhoBase, vendaId: 'v2' },
      totalCentavos: centavos(2000),
      criadaEmMs: 1,
    });
    pendentes.rejeitarPendente('v2', 'acesso.negado');
    const restaurar = () => restaurarVendaRecusada(carrinho, pendentes, pendentes.getState().rejeitadas[0]!);
    return { carrinho, pendentes, restaurar };
  }
  const OUTRO = rascunhoBase.itens.map((i) => ({ ...i, produtoId: 'p9', nome: 'Chaveiro' }));

  it('com o carrinho vazio, restaura sem perguntar', async () => {
    const { carrinho, pendentes, restaurar } = preparar([]);
    expect(await restaurar()).toBe(true);
    expect(carrinho.getState().vendaId).toBe('v2');
    expect(pendentes.getState().rejeitadas).toEqual([]);
  });

  it('com itens no carrinho, pergunta antes: sem a confirmação, nada se perde', async () => {
    const { carrinho, pendentes, restaurar } = preparar(OUTRO);
    const sair = filaDeConfirmacao.assinar(() => undefined);
    const recusado = restaurar();
    expect(filaDeConfirmacao.atual()?.dados.title).toBe('Substituir o carrinho atual?');
    filaDeConfirmacao.responder(false);
    expect(await recusado).toBe(false);
    expect(carrinho.getState().itens.map((i) => i.produtoId)).toEqual(['p9']);
    expect(pendentes.getState().rejeitadas).toHaveLength(1);

    const aceito = restaurar();
    filaDeConfirmacao.responder(true);
    expect(await aceito).toBe(true);
    expect(carrinho.getState()).toMatchObject({ vendaId: 'v2', itens: [{ produtoId: 'p1' }] });
    expect(pendentes.getState().rejeitadas).toEqual([]);
    sair();
  });
});

describe('reconciliarVendasPendentes (F11-T03, AF-03)', () => {
  const escopo = { uid: 'u1', empresaId: 'emp1', lojaId: 'l1' };
  /** As pendentes de antes de recarregar a página: a store nova lê do mesmo armazenamento. */
  function depoisDeRecarregar(ids: readonly string[]) {
    const memoria = criarArmazenamentoEmMemoria();
    const antes = criarStoreDeVendasPendentes(criarArmazenamentoDaSessao(memoria, escopo));
    for (const id of ids)
      antes.adicionarPendente({ id, rascunho: rascunhoBase, totalCentavos: centavos(2000), criadaEmMs: 1 });
    return criarStoreDeVendasPendentes(criarArmazenamentoDaSessao(memoria, escopo));
  }
  const ate = (condicao: () => boolean) => vi.waitFor(() => expect(condicao()).toBe(true));

  it('depois dos envios, confirma a que existe no banco e recusa a que não existe, guardando o rascunho', async () => {
    const store = depoisDeRecarregar(['v-ok', 'v-recusada']);
    expect(store.getState().pendentes.map((p) => p.id)).toEqual(['v-ok', 'v-recusada']);
    const recusadas: string[] = [];
    const existe = vi.fn<(id: string) => Promise<boolean>>(async (id) => id === 'v-ok');
    reconciliarVendasPendentes(store, ['v-ok', 'v-recusada'], { esperarEnvios: async () => true, existe }, (id) =>
      recusadas.push(id),
    );
    await ate(() => store.getState().pendentes.length === 0);
    expect(store.getState().rejeitadas).toMatchObject([
      { id: 'v-recusada', codigoErro: VENDA_NAO_CONFIRMADA, rascunho: rascunhoBase, totalCentavos: 2000 },
    ]);
    expect(recusadas).toEqual(['v-recusada']);
    expect(existe).toHaveBeenCalledTimes(2);
  });

  it('sem rede, espera os envios de novo; a leitura que falha é tentada outra vez; parar encerra', async () => {
    const store = depoisDeRecarregar(['v1']);
    const envios = [false, false, true, true];
    const esperarEnvios = vi.fn<() => Promise<boolean>>(async () => envios.shift() ?? true);
    let leituras = 0;
    const existe = vi.fn<() => Promise<boolean>>(async () => {
      leituras += 1;
      if (leituras === 1) throw new Error('sem rede');
      return true;
    });
    const esperar = vi.fn<() => Promise<void>>(async () => undefined);
    reconciliarVendasPendentes(store, ['v1'], { esperarEnvios, existe }, () => undefined, { esperar });
    await ate(() => store.getState().pendentes.length === 0);
    expect(esperarEnvios).toHaveBeenCalledTimes(4);
    expect(esperar).toHaveBeenCalledTimes(1);
    expect(store.getState().rejeitadas).toEqual([]);

    const outra = depoisDeRecarregar(['v2']);
    const parar = reconciliarVendasPendentes(
      outra,
      ['v2'],
      { esperarEnvios: async () => true, existe: async () => false },
      () => undefined,
    );
    parar();
    await Promise.resolve();
    expect(outra.getState().pendentes).toHaveLength(1);
  });

  it('a leitura que falha sem ser por falta de rede vai para o registro, e a conferência segue (F14-T05, AF-51)', async () => {
    const store = depoisDeRecarregar(['v1']);
    const falhas = [erroApp('rede.indisponivel'), erroApp('acesso.negado')];
    const existe = vi.fn<() => Promise<boolean>>(async () => {
      const falha = falhas.shift();
      if (falha) throw falha;
      return true;
    });
    const registradas: ErroApp[] = [];
    reconciliarVendasPendentes(store, ['v1'], { esperarEnvios: async () => true, existe }, () => undefined, {
      esperar: async () => undefined,
      aoFalhar: (erro) => void registradas.push(erro),
    });
    await ate(() => store.getState().pendentes.length === 0);
    expect(registradas).toEqual([erroApp('acesso.negado')]);
    expect(existe).toHaveBeenCalledTimes(3);
  });

  it('só confere as herdadas que ainda estão pendentes (a venda desta sessão segue pela própria promessa)', async () => {
    const store = depoisDeRecarregar(['herdada']);
    store.adicionarPendente({ id: 'nova', rascunho: rascunhoBase, totalCentavos: centavos(1), criadaEmMs: 2 });
    const existe = vi.fn<(id: string) => Promise<boolean>>(async () => true);
    reconciliarVendasPendentes(
      store,
      ['herdada', 'ja-resolvida'],
      { esperarEnvios: async () => true, existe },
      () => undefined,
    );
    await ate(() => !store.getState().pendentes.some((p) => p.id === 'herdada'));
    expect(store.getState().pendentes.map((p) => p.id)).toEqual(['nova']);
    expect(existe).toHaveBeenCalledWith('herdada');
    expect(existe).toHaveBeenCalledTimes(1);
  });
});
