// Casos de uso no emulador v2 (F3-T06, F6-T02.f; DoD-15): venda, cancelamento, edição, estoque e depósito padrão
// com `firestore.rules` v2 ativas, dois aparelhos ao mesmo tempo (concorrência) e um aparelho sem rede (A6). Os
// aparelhos têm caches separados, como dois tablets: o que um grava só chega ao outro pelo servidor.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  APP_VERSAO,
  CONTA,
  EMPRESA,
  LOJA,
  criarAparelho,
  esperarAviso,
  limparEmulador,
  metaV2,
  portaSemServidor,
  type Aparelho,
} from './suporte';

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

const produtoV2 = (id: string, nome: string, precoCentavos: number) => ({
  ...metaV2(),
  nome,
  nomeBusca: nome.toLowerCase(),
  tipo: 'simples',
  controlaEstoque: true,
  precoCentavos,
  categoriaId: null,
  colecaoId: null,
  disponivelEm: null,
  canais: ['pdv'],
  opcoes: [],
  variantes: [
    {
      id,
      atributos: {},
      sku: null,
      codigoBarras: null,
      precoCentavos: null,
      unidade: 'un',
      casasDecimais: 0,
      controlaLote: false,
      ativo: true,
    },
  ],
  componentes: [],
  ativo: true,
  miniatura: null,
  temFoto: false,
});

beforeEach(async () => {
  await a.comRede();
  await b.comRede();
  await limparEmulador();
  const agora = new Date();
  await a.semear(`${EMPRESA}/Produtos/p1`, produtoV2('p1', 'Botton', 500));
  await a.semear(`${EMPRESA}/Produtos/p2`, produtoV2('p2', 'Chaveiro', 1500));
  await a.semear(`${EMPRESA}/Depositos/d1`, { ...metaV2(), nome: 'Loja', descricao: '', lojaIds: ['principal'] });
  await a.semear(`${EMPRESA}/Depositos/d2`, { ...metaV2(), nome: 'Feira', descricao: '', lojaIds: ['principal'] });
  await a.semear(`${EMPRESA}/Estoques/d1`, {
    atualizadoEm: agora,
    ultimaOperacao: 'semente',
    schemaVersao: 2,
    lojaIds: ['principal'],
    porVariante: { p1: 4, p2: 5 },
    porLote: {},
  });
  await a.semear(`${LOJA}/Configuracoes/estoque`, { ...metaV2(), depositoPadraoId: 'd1' });
  // Aquece o cache de ambos os aparelhos, como fazem os listeners da sessão no app.
  await Promise.all([
    esperarAviso(a.sessao.repositorios.produtos.ouvirParaTelaV1, (l) => l.length >= 2),
    esperarAviso(b.sessao.repositorios.produtos.ouvirParaTelaV1, (l) => l.length >= 2),
    esperarAviso(a.sessao.repositorios.depositos.ouvirParaTelaV1, (l) => l.length >= 2),
    esperarAviso(b.sessao.repositorios.depositos.ouvirParaTelaV1, (l) => l.length >= 2),
  ]);
});

const VENDA = {
  origemId: 'o1',
  eventoNome: 'Feira',
  depositoId: 'd1',
  valorTotal: 25,
  subtotal: 25,
  desconto: 0,
  formaPagamento: 'pix',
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

describe('registrarVenda (v2)', () => {
  it('um lote só: grava Venda, Estoques, Auditoria (com dia), Resumo e Uso/{mes}', async () => {
    const { id, noServidor } = await registrar(a);
    expect(await noServidor).toEqual({ ok: true, valor: undefined });

    const venda = await a.ler(`${LOJA}/Vendas/${id}`);
    expect(venda).toMatchObject({
      status: 'ativa',
      totalCentavos: 2500,
      appVersao: APP_VERSAO,
      vendedorUid: CONTA.uid,
      depositoId: 'd1',
      excluido: false,
    });
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({
      porVariante: { p1: 2, p2: 4 },
      ultimaOperacao: `Venda-${id}-1`,
    });
    const aud = await a.ler(`${EMPRESA}/Auditoria/Venda-${id}-1`);
    expect(aud).toMatchObject({
      entidade: 'Venda',
      entidadeId: id,
      versao: 1,
      evento: 'VendaRegistrada',
      lojaId: 'principal',
    });
    const dia = String(aud?.['dia'] ?? '');
    expect(dia).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await a.ler(`${EMPRESA}/Uso/${dia.slice(0, 7)}`)).toMatchObject({
      vendas: 1,
      ultimaOperacao: `Venda-${id}-1`,
    });
    expect(await a.ler(`${LOJA}/Resumos/${dia}`)).toMatchObject({
      vendas: 1,
      totalCentavos: 2500,
      ultimaOperacao: `Venda-${id}-1`,
    });
  });

  it('sem rede (A6): volta na hora com o id e sobe quando a rede volta', async () => {
    await a.semRede();
    const { id, noServidor } = await registrar(a);
    expect(id).toMatch(/^[A-Za-z0-9]{20}$/);
    expect(await b.ler(`${LOJA}/Vendas/${id}`)).toBeNull();
    let confirmada = false;
    void noServidor.then(() => (confirmada = true));
    await new Promise((resolver) => setTimeout(resolver, 200));
    expect(confirmada).toBe(false);
    await a.comRede();
    expect(await noServidor).toEqual({ ok: true, valor: undefined });
    expect(await b.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ totalCentavos: 2500, status: 'ativa' });
    expect(await b.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 2, p2: 4 } });
  });

  it('duas vendas ao mesmo tempo em dois aparelhos: as duas baixas valem (incremento)', async () => {
    const [v1, v2] = await Promise.all([registrar(a), registrar(b)]);
    await Promise.all([v1.noServidor, v2.noServidor]);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 0, p2: 3 } });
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
    const codigos = resultados.map((r) => (r.ok ? 'ok' : r.erro.codigo));
    expect(codigos).toContain('ok');
    expect(codigos.filter((c) => c !== 'ok')).toHaveLength(1);
    expect(['acesso.negado', 'vendas.jaCancelada']).toContain(codigos.find((c) => c !== 'ok'));
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 4, p2: 5 } });
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({
      status: 'cancelada',
      versao: 2,
      estoqueAplicado: [],
    });
    expect(await a.ler(`${EMPRESA}/Auditoria/Venda-${id}-2`)).toMatchObject({ evento: 'VendaCancelada' });
  });

  // O SDK tenta a transação 5 vezes antes de desistir: no emulador, cerca de 9 s até o rede.indisponivel.
  it('sem servidor: recusado com rede.indisponivel, sem gravar', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    const isolado = criarAparelho(await portaSemServidor());
    const r = await isolado.sessao.casosDeUso.vendas.cancelar(id);
    await isolado.encerrar();
    expect(r.ok ? null : r.erro.codigo).toBe('rede.indisponivel');
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ status: 'ativa' });
  }, 120_000);
});

describe('editarVenda (M2)', () => {
  it('a edição de uma venda que outro aparelho cancelou é recusada', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    expect((await a.sessao.casosDeUso.vendas.cancelar(id)).ok).toBe(true);
    const r = await b.sessao.casosDeUso.vendas.editar(id, { ...VENDA, observacoes: 'mudou' });
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.canceladaNaoEdita');
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ status: 'cancelada', observacoes: '' });
  });

  it('conflito de versão (M2): edição com versaoEsperada desatualizada é recusada', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    expect(await a.sessao.casosDeUso.vendas.editar(id, { ...VENDA, observacoes: 'primeira' })).toEqual({
      ok: true,
      valor: undefined,
    });
    const r = await b.sessao.casosDeUso.vendas.editar(id, { ...VENDA, observacoes: 'segunda', versaoEsperada: 1 });
    expect(r.ok ? null : r.erro.codigo).toBe('concorrencia.conflito');
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ observacoes: 'primeira', versao: 2 });
  });

  it('a edição relê a venda gravada e aplica a diferença no depósito original', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    const editada = { ...VENDA, itens: [{ ...VENDA.itens[0], quantidade: 3, subtotal: 15 }] };
    expect((await b.sessao.casosDeUso.vendas.editar(id, editada)).ok).toBe(true);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 1, p2: 5 } });
    expect(await a.ler(`${EMPRESA}/Auditoria/Venda-${id}-2`)).toMatchObject({ evento: 'VendaEditada' });
  });
});

describe('estoque (v2)', () => {
  it('ajustes ao mesmo tempo em dois aparelhos somam os dois (incremento)', async () => {
    const ajuste = { produtoId: 'p1', delta: 1, depositoId: 'd1', estoqueNaTela: 4, temEntrada: true };
    const [r1, r2] = await Promise.all([
      a.sessao.casosDeUso.estoque.ajustar(ajuste),
      b.sessao.casosDeUso.estoque.ajustar(ajuste),
    ]);
    expect([r1.ok, r2.ok]).toEqual([true, true]);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 6 } });
  });

  it('definir no depósito calcula a diferença na transação no servidor', async () => {
    const r = await a.sessao.casosDeUso.estoque.definir({
      produtoId: 'p1',
      novo: 7,
      depositoId: 'd1',
      estoqueNaTela: 999,
    });
    expect(r.ok).toBe(true);
    expect(await b.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 7 } });
  });

  it('reposição de 600 itens: lotes de até 10 variantes (teto das regras v2), todos gravados', async () => {
    const itens = Array.from({ length: 600 }, (_, i) => ({ produtoId: `q${i}`, quantidade: 1 }));
    expect(await a.sessao.casosDeUso.estoque.repor(itens, null)).toEqual({ ok: true, valor: undefined });
    const est = await b.ler(`${EMPRESA}/Estoques/d1`);
    expect(est?.['porVariante']).toMatchObject({ q0: 1, q599: 1 });
  }, 60_000);

  it('depósito padrão: grava em Configuracoes/estoque da loja', async () => {
    const parar = a.sessao.repositorios.depositos.ouvirParaTelaV1(
      () => undefined,
      () => undefined,
    );
    try {
      await esperarAviso(a.sessao.repositorios.depositos.ouvirParaTelaV1, (l) => l.some((d) => d['padrao'] === true));
      const r = await a.sessao.casosDeUso.estoque.definirDepositoPadrao('d2', ['d1', 'd2']);
      expect(r.ok).toBe(true);
      expect(await b.ler(`${LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: 'd2', versao: 2 });
    } finally {
      parar();
    }
  });
});
