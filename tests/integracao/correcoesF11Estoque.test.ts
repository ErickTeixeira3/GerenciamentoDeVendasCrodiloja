// Correções da Fase 11 no estoque, no emulador, com `firestore.rules` v2 (D-85): cada caso reproduz um achado da
// auditoria (`08-auditoria-de-conformidade.md`) que falhava antes da correção. Dados sintéticos.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EMPRESA, LOJA, criarAparelho, esperarAviso, limparEmulador, metaV2, type Aparelho } from './suporte';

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

/** A venda no formato da tela (em reais): `n` produtos, cada um com `quantidade` unidades de R$ 5. */
const venda = (n: number, depositoId = 'd1', quantidade = 1) => ({
  origemId: 'o1',
  eventoNome: 'Feira',
  depositoId,
  valorTotal: 5 * n * quantidade,
  subtotal: 5 * n * quantidade,
  desconto: 0,
  formaPagamento: 'pix',
  itens: ids(n).map((id) => ({
    produtoId: id,
    nome: `Produto ${id}`,
    quantidade,
    precoUnitario: 5,
    subtotal: 5 * quantidade,
  })),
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
  await esperarAviso(a.sessao.repositorios.produtos.ouvirParaTelaV1, (l) => l.length >= PRODUTOS);
  await esperarAviso(a.sessao.repositorios.depositos.ouvirParaTelaV1, (l) => l.length >= 2);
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
    expect(await a.sessao.casosDeUso.vendas.editar(id, venda(PRODUTOS, 'd1', 2))).toEqual({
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

    expect(await a.sessao.casosDeUso.vendas.editar(r.valor.id, venda(7, 'd2'))).toEqual({ ok: true, valor: undefined });
    expect(await entradasDaAuditoria(`Venda-${r.valor.id}-2`)).toBe(14);
    expect(await saldos('d1')).toEqual(todos(PRODUTOS, SALDO));
    expect(await saldos('d2')).toEqual(todos(7, -1));
  });
});
