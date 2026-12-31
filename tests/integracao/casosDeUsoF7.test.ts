// Casos de uso da Fase 7 no emulador v2 (F7-T04, F7-T07, F7-T08): edição v2 e estoque por depósito com `firestore.rules`.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { EdicaoDaVendaV2 } from '@modulos/vendas/publico/aplicacao';
import type { ItemDaVendaV2 } from '@modulos/vendas/publico/dominio';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
import { EMPRESA, LOJA, criarAparelho, esperarAviso, limparEmulador, metaV2, type Aparelho } from './suporte';
import { valoresDe } from '../suporte/contextoV2';
import { vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';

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
  await a.semear(`${EMPRESA}/Estoques/d2`, {
    atualizadoEm: agora,
    ultimaOperacao: 'semente',
    schemaVersao: 2,
    lojaIds: ['principal'],
    porVariante: {},
    porLote: {},
  });
  await a.semear(`${LOJA}/Configuracoes/estoque`, { ...metaV2(), depositoPadraoId: 'd1' });
  await a.semear(`${EMPRESA}/Uso/atual`, {
    atualizadoEm: agora,
    ultimaOperacao: 'semente',
    schemaVersao: 2,
    lojas: 1,
    produtos: 2,
    depositos: 2,
    membros: 1,
    fotos: 0,
  });
  await Promise.all([
    esperarAviso(valoresDe(a.sessao.repositorios.produtos.ouvir), (l) => l.length >= 2),
    esperarAviso(valoresDe(b.sessao.repositorios.produtos.ouvir), (l) => l.length >= 2),
    // F13-T01: os saldos são uma coleção da sessão à parte (antes vinham no listener dos produtos).
    esperarAviso(valoresDe(a.sessao.repositorios.saldos.ouvir), () => true),
    esperarAviso(valoresDe(b.sessao.repositorios.saldos.ouvir), () => true),
    esperarAviso(valoresDe(a.sessao.repositorios.depositos.ouvir), (l) => l.length >= 2),
    esperarAviso(valoresDe(b.sessao.repositorios.depositos.ouvir), (l) => l.length >= 2),
  ]);
});

// F13-T06 (AF-25): a venda vai como o PDV a manda (`vendaDoPdvV2`), com os mesmos números de antes.
const VENDA = vendaDoPdvDeTeste({
  origem: { id: 'o1', nome: 'Feira' },
  deposito: { depositoId: 'd1', depositoNome: null },
  formaId: 'pix',
  linhas: [
    { produtoId: 'p1', nome: 'Botton', quantidade: 2, precoCentavos: 500 },
    { produtoId: 'p2', nome: 'Chaveiro', quantidade: 1, precoCentavos: 1500 },
  ],
});

const itemEditado = (
  produtoId: string,
  nome: string,
  quantidade: number,
  precoCentavos: number,
  descontoAlocadoCentavos: number,
): ItemDaVendaV2 => ({
  produtoId,
  varianteId: produtoId,
  produtoVersao: 1,
  tipoProduto: 'simples',
  nome,
  varianteDescricao: '',
  categoriaId: null,
  categoriaNome: null,
  colecaoId: null,
  colecaoNome: null,
  unidade: 'un',
  quantidade,
  precoTabelaCentavos: precoCentavos,
  precoUnitarioCentavos: precoCentavos,
  origemPreco: 'TABELA',
  subtotalCentavos: precoCentavos * quantidade,
  descontoAlocadoCentavos,
  totalCentavos: precoCentavos * quantidade - descontoAlocadoCentavos,
});

// A edição v2 que a tela do histórico manda (F13-T06: `EdicaoDaVendaV2`, com o cálculo do domínio em `calculo`).
const EDICAO_V2: EdicaoDaVendaV2 = {
  versaoEsperada: 1,
  origemAlterada: true,
  origemId: 'o2',
  origemNome: 'Loja',
  depositoId: 'd2',
  formaPagamento: 'debito',
  observacoes: 'v2 editada',
  descontosDesligados: ['regra:o2'],
  calculo: {
    subtotalCentavos: centavos(2500),
    descontoCentavos: centavos(200),
    totalCentavos: centavos(2300),
    taxaCentavos: centavos(46),
    comissaoCentavos: centavos(115),
    liquidoCentavos: centavos(2254),
    ajustes: [
      {
        chave: 'manual',
        tipo: 'MANUAL',
        refId: null,
        nome: 'Desconto manual',
        config: { modo: 'valor', centavos: centavos(200) },
        baseCentavos: 2500,
        valorCentavos: 200,
        automatico: false,
      },
    ],
    comissoes: [
      {
        tipo: 'origem',
        refId: 'o2',
        beneficiarioUid: null,
        config: { modo: 'percentual', bp: bp(500) },
        baseCentavos: 2300,
        valorCentavos: 115,
      },
    ],
    itens: [itemEditado('p1', 'Botton', 2, 500, 80), itemEditado('p2', 'Chaveiro', 1, 1500, 120)],
  },
};

describe('edição v2 (F7-T04)', () => {
  it('recalcula taxa, comissão, ajusta depósitos na troca e envia versaoEsperada', async () => {
    const reg = await a.sessao.casosDeUso.vendas.registrar(VENDA);
    if (!reg.ok) throw new Error(reg.erro.codigo);
    const { id, noServidor } = reg.valor;
    await noServidor;
    const r = await b.sessao.casosDeUso.vendas.editar(id, EDICAO_V2);
    expect(r).toEqual({ ok: true, valor: undefined });
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({
      versao: 2,
      origemId: 'o2',
      depositoId: 'd2',
      totalCentavos: 2300,
      taxaCentavos: 46,
      comissaoCentavos: 115,
      liquidoCentavos: 2254,
      descontosDesligados: ['regra:o2'],
    });
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 4, p2: 5 } });
    expect(await a.ler(`${EMPRESA}/Estoques/d2`)).toMatchObject({ porVariante: { p1: -2, p2: -1 } });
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
    const parar = valoresDe(a.sessao.repositorios.depositos.ouvir)(
      () => undefined,
      () => undefined,
    );
    try {
      await esperarAviso(valoresDe(a.sessao.repositorios.depositos.ouvir), (l) => l.some((d) => d.padrao));
      const r = await a.sessao.casosDeUso.estoque.definirDepositoPadrao('d2', ['d1', 'd2']);
      expect(r.ok).toBe(true);
      expect(await b.ler(`${LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: 'd2', versao: 2 });
    } finally {
      parar();
    }
  });

  it('F7-T07: transferência, histórico por produto e excluir depósito padrão transferindo sob regras v2', async () => {
    expect(
      await a.sessao.casosDeUso.estoque.transferir({
        origemId: 'd1',
        destinoId: 'd2',
        itens: [{ produtoId: 'p1', quantidade: 3 }],
        motivo: 'Feira',
      }),
    ).toEqual({ ok: true, valor: undefined });
    expect(await b.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 1, p2: 5 } });
    expect(await b.ler(`${EMPRESA}/Estoques/d2`)).toMatchObject({ porVariante: { p1: 3 } });

    const { listarMovimentos } = a.sessao.casosDeUso.estoque;
    const movimentos = await listarMovimentos('p1', ['d1', 'd2'], 10);
    expect(movimentos.map((m) => [m.tipo, m.depositoId, m.delta])).toEqual(
      expect.arrayContaining([
        ['TRANSFERENCIA_SAIDA', 'd1', -3],
        ['TRANSFERENCIA_ENTRADA', 'd2', 3],
      ]),
    );
    // Só os depósitos pedidos, os da loja, do mais novo para o mais antigo (F15-T05.e, AF-71).
    expect((await listarMovimentos('p1', ['d2'], 10)).map((m) => [m.tipo, m.depositoId])).toEqual([
      ['TRANSFERENCIA_ENTRADA', 'd2'],
    ]);
    // Mais de 30 depósitos não cabem num filtro `in`: são duas consultas.
    const muitos = ['d1', ...Array.from({ length: 35 }, (_, i) => `x${i}`), 'd2'];
    expect(new Set((await listarMovimentos('p1', muitos, 10)).map((m) => m.id))).toEqual(
      new Set(movimentos.map((m) => m.id)),
    );

    expect(await a.sessao.repositorios.depositos.excluir('d1', { transferirParaId: 'd2' })).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(await b.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 0, p2: 0 } });
    expect(await b.ler(`${EMPRESA}/Estoques/d2`)).toMatchObject({ porVariante: { p1: 4, p2: 5 } });
    expect(await b.ler(`${LOJA}/Configuracoes/estoque`)).toMatchObject({ depositoPadraoId: 'd2', versao: 2 });
  });

  it('F7-T08 (A4): venda concorrente reduz estoque e editar o produto depois não restaura o saldo antigo', async () => {
    const criado = await a.sessao.repositorios.produtos.criar({ nome: 'Pin', precoCentavos: centavos(500) });
    if (!criado.ok) throw new Error(criado.erro.codigo);
    const p3Id = criado.valor.id;
    const def = await a.sessao.casosDeUso.estoque.definir({
      produtoId: p3Id,
      novo: 4,
      depositoId: 'd1',
      estoqueNaTela: 0,
    });
    expect(def).toEqual({ ok: true, valor: undefined });
    await Promise.all([
      esperarAviso(valoresDe(a.sessao.repositorios.produtos.ouvir), (l) => l.some((p) => p.id === p3Id)),
      esperarAviso(valoresDe(b.sessao.repositorios.produtos.ouvir), (l) => l.some((p) => p.id === p3Id)),
    ]);
    const reg = await b.sessao.casosDeUso.vendas.registrar(
      vendaDoPdvDeTeste({
        origem: { id: 'o1', nome: 'Feira' },
        deposito: { depositoId: 'd1', depositoNome: null },
        formaId: 'pix',
        linhas: [{ produtoId: p3Id, nome: 'Pin', quantidade: 1, precoCentavos: 500 }],
      }),
    );
    if (!reg.ok) throw new Error(reg.erro.codigo);
    await reg.valor.noServidor;
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { [p3Id]: 3 } });

    const ed = await a.sessao.repositorios.produtos.atualizar(
      p3Id,
      {
        nome: 'Pin',
        precoCentavos: centavos(600),
        custoCentavos: centavos(0),
        ativo: true,
        fotoUrl: '',
        estoqueInicial: 99,
      },
      { versao: null, fotoUrl: null },
    );
    expect(ed).toEqual({ ok: true, valor: undefined });
    expect(await b.ler(`${EMPRESA}/Produtos/${p3Id}`)).toMatchObject({ precoCentavos: 600 });
    expect(await b.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { [p3Id]: 3 } });
  });
});
