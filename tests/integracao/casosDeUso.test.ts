// Casos de uso no emulador (F3-T06; DoD-15): venda, cancelamento, edição, estoque e depósito padrão, com dois
// aparelhos ao mesmo tempo (concorrência) e um aparelho sem rede (A6). Os aparelhos têm caches separados, como dois
// tablets: o que um grava só chega ao outro pelo servidor.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { APP_VERSAO, criarAparelho, limparEmulador, portaSemServidor, type Aparelho } from './suporte';

let a: Aparelho;
let b: Aparelho;
beforeAll(() => {
  a = criarAparelho();
  b = criarAparelho();
});
afterAll(async () => {
  await a.encerrar();
  await b.encerrar();
});
beforeEach(async () => {
  await limparEmulador();
  await a.semear('Produtos/p1', { nome: 'Botton', estoque: 10, estoquePorDeposito: { d1: 4 }, excluido: false });
  await a.semear('Produtos/p2', { nome: 'Chaveiro', estoque: 5, excluido: false });
  await a.semear('Depositos/d1', { nome: 'Loja', padrao: true, excluido: false });
  await a.semear('Depositos/d2', { nome: 'Feira', padrao: false, excluido: false });
});

const VENDA = {
  depositoId: 'd1',
  valorTotal: 25,
  subtotal: 25,
  desconto: 0,
  formaPagamento: 'pix',
  eventoNome: 'Feira',
  itens: [
    { produtoId: 'p1', nome: 'Botton', quantidade: 2, precoUnitario: 5, subtotal: 10 },
    { produtoId: 'p2', nome: 'Chaveiro', quantidade: 1, precoUnitario: 15, subtotal: 15 },
  ],
};

async function registrar(aparelho: Aparelho, venda: Record<string, unknown> = VENDA) {
  const r = await aparelho.sessao.casosDeUso.vendas.registrar(venda);
  if (!r.ok) throw new Error(r.erro.codigo);
  return r.valor;
}

describe('registrarVenda', () => {
  it('um lote só: a venda com a versão do app e a baixa no depósito (A1 no produto sem entrada)', async () => {
    const { id, noServidor } = await registrar(a);
    expect(await noServidor).toEqual({ ok: true, valor: undefined });
    expect(await a.ler(`Vendas/${id}`)).toMatchObject({ valorTotal: 25, excluido: false, appVersao: APP_VERSAO });
    expect(await a.ler('Produtos/p1')).toMatchObject({ estoque: 8, estoquePorDeposito: { d1: 2 } });
    expect(await a.ler('Produtos/p2')).toMatchObject({ estoque: 4 });
  });

  it('sem rede (A6): volta na hora com o id e sobe quando a rede volta', async () => {
    await a.semRede();
    const { id, noServidor } = await registrar(a);
    expect(id).toMatch(/^[A-Za-z0-9]{20}$/);
    expect(await b.ler(`Vendas/${id}`)).toBeNull();
    let confirmada = false;
    void noServidor.then(() => (confirmada = true));
    await new Promise((resolver) => setTimeout(resolver, 200));
    expect(confirmada).toBe(false);
    await a.comRede();
    expect(await noServidor).toEqual({ ok: true, valor: undefined });
    expect(await b.ler(`Vendas/${id}`)).toMatchObject({ valorTotal: 25 });
    expect(await b.ler('Produtos/p1')).toMatchObject({ estoque: 8 });
  });

  it('duas vendas ao mesmo tempo em dois aparelhos: as duas baixas valem (incremento)', async () => {
    const [v1, v2] = await Promise.all([registrar(a), registrar(b)]);
    await Promise.all([v1.noServidor, v2.noServidor]);
    expect(await a.ler('Produtos/p1')).toMatchObject({ estoque: 6, estoquePorDeposito: { d1: 0 } });
  });
});

describe('cancelarVenda (M1)', () => {
  it('dois aparelhos cancelam a mesma venda ao mesmo tempo: um cancela, o outro recebe "já cancelada"', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    const resultados = await Promise.all([
      a.sessao.casosDeUso.vendas.cancelar(id),
      b.sessao.casosDeUso.vendas.cancelar(id),
    ]);
    const codigos = resultados.map((r) => (r.ok ? 'ok' : r.erro.codigo)).sort();
    expect(codigos).toEqual(['ok', 'vendas.jaCancelada']);
    // o estoque volta uma vez só
    expect(await a.ler('Produtos/p1')).toMatchObject({ estoque: 10, estoquePorDeposito: { d1: 4 } });
    expect(await a.ler(`Vendas/${id}`)).toMatchObject({ excluido: true, cancelada: true });
  });

  // O SDK tenta a transação 5 vezes antes de desistir: no emulador, cerca de 9 s até o rede.indisponivel.
  it('sem servidor: recusado com rede.indisponivel, sem gravar', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    const isolado = criarAparelho(await portaSemServidor());
    const r = await isolado.sessao.casosDeUso.vendas.cancelar(id);
    await isolado.encerrar();
    expect(r.ok ? null : r.erro.codigo).toBe('rede.indisponivel');
    expect(await a.ler(`Vendas/${id}`)).toMatchObject({ excluido: false });
  }, 120_000);
});

describe('editarVenda (M2)', () => {
  it('a edição de uma venda que outro aparelho cancelou é recusada', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    expect((await a.sessao.casosDeUso.vendas.cancelar(id)).ok).toBe(true);
    const r = await b.sessao.casosDeUso.vendas.editar(id, { ...VENDA, observacoes: 'mudou' });
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.canceladaNaoEdita');
    expect(await a.ler(`Vendas/${id}`)).not.toHaveProperty('observacoes');
  });

  it('a edição relê a venda gravada e aplica a diferença no depósito original', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    const editada = { ...VENDA, itens: [{ ...VENDA.itens[0], quantidade: 3, subtotal: 15 }] };
    expect((await b.sessao.casosDeUso.vendas.editar(id, editada)).ok).toBe(true);
    // p1: 2 → 3 (mais uma baixa); p2 saiu da venda (volta 1)
    expect(await a.ler('Produtos/p1')).toMatchObject({ estoque: 7, estoquePorDeposito: { d1: 1 } });
    expect(await a.ler('Produtos/p2')).toMatchObject({ estoque: 5 });
  });
});

describe('estoque', () => {
  it('ajustes ao mesmo tempo em dois aparelhos somam os dois (incremento)', async () => {
    const ajuste = { produtoId: 'p1', delta: 1, depositoId: 'd1', estoqueNaTela: 4, temEntrada: true };
    const [r1, r2] = await Promise.all([
      a.sessao.casosDeUso.estoque.ajustar(ajuste),
      b.sessao.casosDeUso.estoque.ajustar(ajuste),
    ]);
    expect([r1.ok, r2.ok]).toEqual([true, true]);
    expect(await a.ler('Produtos/p1')).toMatchObject({ estoque: 12, estoquePorDeposito: { d1: 6 } });
  });

  it('definir no depósito grava o número e soma ao total a diferença para a tela', async () => {
    const r = await a.sessao.casosDeUso.estoque.definir({
      produtoId: 'p1',
      novo: 7,
      depositoId: 'd1',
      estoqueNaTela: 4,
    });
    expect(r.ok).toBe(true);
    expect(await b.ler('Produtos/p1')).toMatchObject({ estoque: 13, estoquePorDeposito: { d1: 7 } });
  });

  it('reposição de 600 itens: vários lotes, todos gravados (o lote único estourava acima de 500)', async () => {
    const itens = Array.from({ length: 600 }, (_, i) => ({ produtoId: `q${i}`, quantidade: 1 }));
    await Promise.all(itens.map((i) => a.semear(`Produtos/${i.produtoId}`, { nome: i.produtoId, estoque: 0 })));
    expect(await a.sessao.casosDeUso.estoque.repor(itens, null)).toEqual({ ok: true, valor: undefined });
    expect(await b.ler('Produtos/q0')).toMatchObject({ estoque: 1 });
    expect(await b.ler('Produtos/q599')).toMatchObject({ estoque: 1 });
  }, 60_000);

  it('depósito padrão: todos de uma vez', async () => {
    const r = await a.sessao.casosDeUso.estoque.definirDepositoPadrao('d2', ['d1', 'd2']);
    expect(r.ok).toBe(true);
    expect(await b.ler('Depositos/d1')).toMatchObject({ padrao: false });
    expect(await b.ler('Depositos/d2')).toMatchObject({ padrao: true });
  });
});
