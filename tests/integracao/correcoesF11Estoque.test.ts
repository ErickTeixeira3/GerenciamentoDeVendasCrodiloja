// Correções da Fase 11 no estoque, no emulador, com `firestore.rules` v2 (D-85): cada caso reproduz um achado da
// auditoria (`08-auditoria-de-conformidade.md`) que falhava antes da correção. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  EMPRESA,
  LOJA,
  controlarLotes,
  criarAparelho,
  esperarAviso,
  limparEmulador,
  metaV2,
  type Aparelho,
} from './suporte';
import { valoresDe } from '../suporte/contextoV2';
import { edicaoDeTeste, vendaDoPdvDeTeste, type LinhaDeTeste } from '../suporte/vendaDoPdv';

let a: Aparelho;
beforeAll(() => {
  a = criarAparelho();
});
afterAll(async () => {
  await a.encerrar();
});

const PRODUTOS = 11;
const SALDO = 20;
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i + 1}`);

const produtoV2 = (id: string) => ({
  ...metaV2(),
  nome: `Produto ${id}`,
  nomeBusca: `produto ${id}`,
  tipo: 'simples',
  controlaEstoque: true,
  precoCentavos: 500,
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

const estoque = (porVariante: Record<string, number>) => ({
  atualizadoEm: new Date(),
  ultimaOperacao: 'semente',
  schemaVersao: 2,
  lojaIds: ['principal'],
  porVariante,
  porLote: {},
});

/** `n` produtos, cada um com `quantidade` unidades de R$ 5. */
const linhas = (n: number, quantidade: number): LinhaDeTeste[] =>
  ids(n).map((id) => ({ produtoId: id, nome: `Produto ${id}`, quantidade, precoCentavos: 500 }));

/** A venda como o PDV a manda (F13-T06: `vendaDoPdvV2`), no depósito d1. */
const venda = (n: number) =>
  vendaDoPdvDeTeste({
    origem: { id: 'o1', nome: 'Feira' },
    deposito: { depositoId: 'd1', depositoNome: null },
    formaId: 'pix',
    linhas: linhas(n, 1),
  });

/** A edição como a tela do histórico a manda (F13-T06: `EdicaoDaVendaV2`), no depósito dado. */
const edicao = (n: number, depositoId: string, quantidade = 1) =>
  edicaoDeTeste({
    origem: { id: 'o1', nome: 'Feira' },
    depositoId,
    formaPagamento: 'pix',
    linhas: linhas(n, quantidade),
  });

const saldos = async (deposito: string) =>
  ((await a.ler(`${EMPRESA}/Estoques/${deposito}`))?.['porVariante'] ?? {}) as Record<string, number>;
const todos = (n: number, valor: number) => Object.fromEntries(ids(n).map((id) => [id, valor]));
const entradasDaAuditoria = async (id: string) =>
  ((await a.ler(`${EMPRESA}/Auditoria/${id}`))?.['estoqueDelta'] as unknown[] | null)?.length ?? 0;

beforeEach(async () => {
  await a.comRede();
  await limparEmulador();
  for (const id of ids(PRODUTOS)) await a.semear(`${EMPRESA}/Produtos/${id}`, produtoV2(id));
  await a.semear(`${EMPRESA}/Depositos/d1`, { ...metaV2(), nome: 'Loja', descricao: '', lojaIds: ['principal'] });
  await a.semear(`${EMPRESA}/Depositos/d2`, { ...metaV2(), nome: 'Feira', descricao: '', lojaIds: ['principal'] });
  await a.semear(`${EMPRESA}/Estoques/d1`, estoque(todos(PRODUTOS, SALDO)));
  await a.semear(`${EMPRESA}/Estoques/d2`, estoque({}));
  await a.semear(`${LOJA}/Configuracoes/estoque`, { ...metaV2(), depositoPadraoId: 'd1' });
  await esperarAviso(valoresDe(a.sessao.repositorios.produtos.ouvir), (l) => l.length >= PRODUTOS);
  // F13-T01: os saldos são uma coleção da sessão à parte (antes vinham no listener dos produtos).
  await esperarAviso(valoresDe(a.sessao.repositorios.saldos.ouvir), () => true);
  await esperarAviso(valoresDe(a.sessao.repositorios.depositos.ouvir), (l) => l.length >= 2);
});

describe('F11-T02 · teto de estoque por lote (AF-02, D-88)', () => {
  it('a venda, a edição e o cancelamento de 11 pares produto × depósito são aceitos pelo servidor', async () => {
    const r = await a.sessao.casosDeUso.vendas.registrar(venda(PRODUTOS));
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(await r.valor.noServidor).toEqual({ ok: true, valor: undefined });
    const id = r.valor.id;
    expect(await saldos('d1')).toEqual(todos(PRODUTOS, SALDO - 1));
    expect(await entradasDaAuditoria(`Venda-${id}-1`)).toBe(PRODUTOS);

    // Edição: mais uma unidade de cada produto, no mesmo depósito.
    expect(await a.sessao.casosDeUso.vendas.editar(id, edicao(PRODUTOS, 'd1', 2))).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(await saldos('d1')).toEqual(todos(PRODUTOS, SALDO - 2));
    expect(await entradasDaAuditoria(`Venda-${id}-2`)).toBe(PRODUTOS);

    // Cancelamento: devolve tudo.
    expect(await a.sessao.casosDeUso.vendas.cancelar(id)).toEqual({ ok: true, valor: undefined });
    expect(await saldos('d1')).toEqual(todos(PRODUTOS, SALDO));
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ status: 'cancelada', versao: 3 });
  });

  it('a edição que muda de depósito a maior venda real (7 pares) grava 14 entradas e é aceita', async () => {
    const r = await a.sessao.casosDeUso.vendas.registrar(venda(7));
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(await r.valor.noServidor).toEqual({ ok: true, valor: undefined });

    expect(await a.sessao.casosDeUso.vendas.editar(r.valor.id, edicao(7, 'd2'))).toEqual({
      ok: true,
      valor: undefined,
    });
    expect(await entradasDaAuditoria(`Venda-${r.valor.id}-2`)).toBe(14);
    expect(await saldos('d1')).toEqual(todos(PRODUTOS, SALDO));
    expect(await saldos('d2')).toEqual(todos(7, -1));
  });
});

describe('F11-T07.a · exclusão de depósito retomável (AF-08, D-95, D-96)', () => {
  const variantes = (n: number) => Array.from({ length: n }, (_, i) => `q${i + 1}`);
  const deVariantes = (n: number, valor: number) => Object.fromEntries(variantes(n).map((id) => [id, valor]));
  const origem = (nome: string, depositoId: string, excluido = false) => ({
    ...metaV2(),
    nome,
    nomeBusca: nome.toLowerCase(),
    depositoId,
    ...(excluido ? { excluido: true, excluidoEm: new Date(), excluidoPorUid: 'semente' } : {}),
  });

  /** `d3` é o padrão da loja, com `n` variantes de saldo 3 e duas origens ativas (e uma excluída) ligadas a ele. */
  async function prepararPadrao(n: number) {
    await a.semear(`${EMPRESA}/Depositos/d3`, { ...metaV2(), nome: 'Atacado', descricao: '', lojaIds: ['principal'] });
    await a.semear(`${EMPRESA}/Estoques/d3`, estoque(deVariantes(n, 3)));
    await a.semear(`${LOJA}/Configuracoes/estoque`, { ...metaV2(), depositoPadraoId: 'd3' });
    await a.semear(`${EMPRESA}/Uso/atual`, {
      atualizadoEm: new Date(),
      ultimaOperacao: 'semente',
      schemaVersao: 2,
      lojas: 1,
      produtos: PRODUTOS,
      depositos: 3,
      membros: 1,
      fotos: 0,
    });
    await a.semear(`${LOJA}/Origens/o1`, origem('Feira', 'd3'));
    await a.semear(`${LOJA}/Origens/o2`, origem('Bazar', 'd3'));
    await a.semear(`${LOJA}/Origens/o3`, origem('Loja', 'd1'));
    await a.semear(`${LOJA}/Origens/o4`, origem('Antiga', 'd3', true));
    const controle = controlarLotes();
    const b = criarAparelho(undefined, { envolverFonte: controle.envolver });
    await Promise.all([
      esperarAviso(valoresDe(b.sessao.repositorios.depositos.ouvir), (l) => l.filter((d) => !d.excluido).length >= 3),
      esperarAviso(valoresDe(b.sessao.repositorios.origens.ouvir), (l) => l.filter((o) => !o.excluido).length >= 3),
    ]);
    return { b, controle };
  }

  /** O depósito, as origens, o padrão e o uso, como o servidor os tem. */
  const situacao = async () => ({
    excluido: (await a.ler(`${EMPRESA}/Depositos/d3`))?.['excluido'],
    padrao: (await a.ler(`${LOJA}/Configuracoes/estoque`))?.['depositoPadraoId'],
    depositos: (await a.ler(`${EMPRESA}/Uso/atual`))?.['depositos'],
    origens: await Promise.all(
      ['o1', 'o2', 'o3', 'o4'].map(async (o) => (await a.ler(`${LOJA}/Origens/${o}`))?.['depositoId']),
    ),
  });
  const ANTES = { excluido: false, padrao: 'd3', depositos: 3, origens: ['d3', 'd3', 'd1', 'd3'] };

  it('zerando 20 variantes: a falha no último lote deixa tudo ativo; repetir termina, com o padrão em outro ativo', async () => {
    const { b, controle } = await prepararPadrao(20);
    try {
      controle.falharNo = controle.enviados + 2;
      expect(await b.sessao.repositorios.depositos.excluir('d3')).toMatchObject({
        ok: false,
        erro: { codigo: 'rede.indisponivel' },
      });
      expect(await situacao()).toEqual(ANTES);
      expect(Object.values(await saldos('d3')).filter((q) => q !== 0)).toHaveLength(5);

      const antes = controle.enviados;
      expect(await b.sessao.repositorios.depositos.excluir('d3')).toEqual({ ok: true, valor: undefined });
      expect(controle.enviados - antes).toBe(1);
      // O padrão vai para o primeiro outro ativo em ordem alfabética: "Feira" (d2) antes de "Loja" (d1).
      expect(await situacao()).toEqual({
        excluido: true,
        padrao: 'd2',
        depositos: 2,
        origens: [null, null, 'd1', 'd3'],
      });
      expect(await saldos('d3')).toEqual(deVariantes(20, 0));
    } finally {
      await b.encerrar();
    }
  });

  it('transferindo 20 variantes: a falha no meio deixa o depósito ativo; repetir transfere o resto e o padrão vai ao destino', async () => {
    const { b, controle } = await prepararPadrao(20);
    try {
      controle.falharNo = controle.enviados + 2;
      const excluir = () => b.sessao.repositorios.depositos.excluir('d3', { transferirParaId: 'd1' });
      expect(await excluir()).toMatchObject({ ok: false, erro: { codigo: 'rede.indisponivel' } });
      expect(await situacao()).toEqual(ANTES);
      expect(await saldos('d1')).toEqual({ ...todos(PRODUTOS, SALDO), ...deVariantes(7, 3) });

      const antes = controle.enviados;
      expect(await excluir()).toEqual({ ok: true, valor: undefined });
      expect(controle.enviados - antes).toBe(2);
      expect(await situacao()).toEqual({
        excluido: true,
        padrao: 'd1',
        depositos: 2,
        origens: [null, null, 'd1', 'd3'],
      });
      expect(await saldos('d1')).toEqual({ ...todos(PRODUTOS, SALDO), ...deVariantes(20, 3) });
      expect(await saldos('d3')).toEqual(deVariantes(20, 0));
    } finally {
      await b.encerrar();
    }
  });

  it('até 15 variantes, um lote só com a operação, a exclusão, o padrão, o uso e as origens, aceito pelas regras', async () => {
    const { b, controle } = await prepararPadrao(15);
    try {
      const antes = controle.enviados;
      expect(await b.sessao.repositorios.depositos.excluir('d3')).toEqual({ ok: true, valor: undefined });
      expect(controle.enviados - antes).toBe(1);
      expect(await situacao()).toEqual({
        excluido: true,
        padrao: 'd2',
        depositos: 2,
        origens: [null, null, 'd1', 'd3'],
      });
      expect(await saldos('d3')).toEqual(deVariantes(15, 0));
    } finally {
      await b.encerrar();
    }
  });
});
