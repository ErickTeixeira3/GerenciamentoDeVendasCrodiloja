// Casos de uso no emulador v2 (F3-T06, F6-T02.f; DoD-15): venda, cancelamento, edição, estoque e depósito padrão
// com `firestore.rules` v2 ativas, dois aparelhos ao mesmo tempo (concorrência) e um aparelho sem rede (A6). Os
// aparelhos têm caches separados, como dois tablets: o que um grava só chega ao outro pelo servidor.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { configDePagamentosDeLegado } from '@modulos/pagamentos/publico/dominio';
import {
  calcularCheckoutV2,
  vendaDoPdvV2,
  type ItemDoCarrinho,
  type VendaDoPdvV2,
} from '@modulos/vendas/publico/dominio';
import { bp, centavos } from '@plataforma/dominio/dinheiro';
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
import { valoresDe } from '../suporte/contextoV2';
import { edicaoDeTeste, vendaDoPdvDeTeste, type EdicaoDeTeste, type LinhaDeTeste } from '../suporte/vendaDoPdv';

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
  // Aquece o cache de ambos os aparelhos, como fazem os listeners da sessão no app.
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

// F13-T06 (AF-25): a venda vai como o PDV a manda (`vendaDoPdvV2`), e a edição como a tela do histórico a manda
// (`EdicaoDaVendaV2`); os números são os mesmos de antes (R$ 25,00 em 2 Bottons e 1 Chaveiro, no pix).
const LINHAS: readonly LinhaDeTeste[] = [
  { produtoId: 'p1', nome: 'Botton', quantidade: 2, precoCentavos: 500 },
  { produtoId: 'p2', nome: 'Chaveiro', quantidade: 1, precoCentavos: 1500 },
];

const VENDA = vendaDoPdvDeTeste({
  origem: { id: 'o1', nome: 'Feira' },
  deposito: { depositoId: 'd1', depositoNome: null },
  formaId: 'pix',
  linhas: LINHAS,
});

/** A edição da VENDA, no mesmo depósito, com o que o teste muda. */
const edicao = (mudar: Partial<EdicaoDeTeste> = {}) =>
  edicaoDeTeste({ origem: { id: 'o1', nome: 'Feira' }, depositoId: 'd1', linhas: LINHAS, ...mudar });

async function registrar(aparelho: Aparelho, venda: VendaDoPdvV2 = VENDA) {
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
    // F11-T06: o resumo sai na schemaVersao 3, com o "sem regra" (sem regra de preço na venda, é o próprio total).
    expect(await a.ler(`${LOJA}/Resumos/${dia}`)).toMatchObject({
      vendas: 1,
      totalCentavos: 2500,
      semRegraCentavos: 2500,
      schemaVersao: 3,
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

  it('F13-T05 (AF-27; PDVVEN-36): a mesma venda enviada de novo, com o id do rascunho, não grava outra nem baixa de novo', async () => {
    const r1 = await a.sessao.casosDeUso.vendas.registrar(VENDA, 'venda-do-rascunho');
    if (!r1.ok) throw new Error(r1.erro.codigo);
    const r2 = await a.sessao.casosDeUso.vendas.registrar(VENDA, 'venda-do-rascunho');
    if (!r2.ok) throw new Error(r2.erro.codigo);
    expect([r1.valor.id, r1.valor.jaRegistrada, r2.valor.id, r2.valor.jaRegistrada]).toEqual([
      'venda-do-rascunho',
      undefined,
      'venda-do-rascunho',
      true,
    ]);
    await Promise.all([r1.valor.noServidor, r2.valor.noServidor]);
    expect(await b.ler(`${LOJA}/Vendas/venda-do-rascunho`)).toMatchObject({ status: 'ativa', totalCentavos: 2500 });
    expect(await b.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 2, p2: 4 } });
  });

  it('duas vendas ao mesmo tempo em dois aparelhos: as duas baixas valem (incremento)', async () => {
    const [v1, v2] = await Promise.all([registrar(a), registrar(b)]);
    await Promise.all([v1.noServidor, v2.noServidor]);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 0, p2: 3 } });
  });

  it('checkout@2 (F7-T02): grava ajustes em cascata, descontosDesligados e alocações sob regras v2', async () => {
    const itens: ItemDoCarrinho[] = [
      {
        produtoId: 'p1',
        nome: 'Botton',
        quantidade: 2,
        preco: {
          precoUnitarioCentavos: centavos(500),
          precoTabelaCentavos: centavos(500),
          origemPreco: 'TABELA',
          regraId: null,
          regraNome: null,
        },
        precoCustoCentavos: centavos(0),
        categoriaId: null,
        colecaoId: null,
      },
      {
        produtoId: 'p2',
        nome: 'Chaveiro',
        quantidade: 1,
        preco: {
          precoUnitarioCentavos: centavos(1500),
          precoTabelaCentavos: centavos(1500),
          origemPreco: 'TABELA',
          regraId: null,
          regraNome: null,
        },
        precoCustoCentavos: centavos(0),
        categoriaId: null,
        colecaoId: null,
      },
    ];
    const regra = {
      id: 'o1',
      origemId: 'o1',
      origemNome: 'Feira',
      ativo: true,
      comissao: { modo: 'percentual' as const, bp: bp(500) },
      descontoPadrao: { modo: 'percentual' as const, bp: bp(1000) },
      precosPorProduto: {},
      precosPorColecao: {},
      precosPorCategoria: {},
    };
    const checkout = calcularCheckoutV2(itens, {
      contexto: {
        origemId: 'o1',
        regra,
        promocoes: [
          {
            id: 'pr1',
            nome: 'Geral 10%',
            ativo: true,
            tipoAlvo: 'geral',
            alvoIds: [],
            quantidadeMinima: 1,
            modoAplicacao: 'atingiu',
            desconto: { modo: 'percentual', bp: bp(1000) },
            origemIds: null,
            ordem: 0,
          },
        ],
        pagamentos: configDePagamentosDeLegado({
          pix: { taxa: { ativo: false, tipo: 'pct', valor: 0 }, desconto: { ativo: true, tipo: 'pct', valor: 10 } },
        }),
        formaId: 'pix',
      },
      descontoManual: { modo: 'valor', centavos: centavos(25) },
      descontosDesligados: ['regra:o1'],
    });
    const payload = vendaDoPdvV2(checkout, {
      origem: { id: 'o1', nome: 'Feira' },
      deposito: { depositoId: 'd1', depositoNome: 'Loja' },
      regra,
      formaId: 'pix',
      descontosDesligados: ['regra:o1'],
      observacoes: '',
      criadoPor: CONTA.email,
    });
    const { id, noServidor } = await registrar(a, payload);
    expect(await noServidor).toEqual({ ok: true, valor: undefined });

    const venda = await a.ler(`${LOJA}/Vendas/${id}`);
    // Subtotal 2500 -> promo 10% (-250 -> 2250) -> regra desligada -> pix 10% (-225 -> 2025) -> manual -25 = 2000
    expect(venda).toMatchObject({
      versaoMotor: 'checkout@2',
      descontosDesligados: ['regra:o1'],
      subtotalCentavos: 2500,
      descontoCentavos: 500,
      totalCentavos: 2000,
      comissaoCentavos: 100,
    });
    const ajustes = venda?.['ajustes'] as Array<Record<string, unknown>>;
    expect(ajustes.map((aj) => [aj['tipo'], aj['valorCentavos']])).toEqual([
      ['PROMOCAO', 250],
      ['FORMA_PAGAMENTO', 225],
      ['MANUAL', 25],
    ]);
    expect(ajustes.every((aj) => !('desligado' in aj))).toBe(true);
    const itensGravados = venda?.['itens'] as Array<Record<string, unknown>>;
    expect(itensGravados.reduce((s, it) => s + Number(it['descontoAlocadoCentavos']), 0)).toBe(500);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 2, p2: 4 } });
    const aud = await a.ler(`${EMPRESA}/Auditoria/Venda-${id}-1`);
    const dia = String(aud?.['dia'] ?? '');
    expect(await a.ler(`${LOJA}/Resumos/${dia}`)).toMatchObject({ vendas: 1, totalCentavos: 2000 });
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

  it('venda movida para outro depósito na edição estorna no depósito novo ao cancelar', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 2, p2: 4 } });
    expect((await a.sessao.casosDeUso.vendas.editar(id, edicao({ depositoId: 'd2' }))).ok).toBe(true);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 4, p2: 5 } });
    expect(await a.ler(`${EMPRESA}/Estoques/d2`)).toMatchObject({ porVariante: { p1: -2, p2: -1 } });

    expect((await b.sessao.casosDeUso.vendas.cancelar(id, 'estorno depósito d2')).ok).toBe(true);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 4, p2: 5 } });
    expect(await a.ler(`${EMPRESA}/Estoques/d2`)).toMatchObject({ porVariante: { p1: 0, p2: 0 } });
  });
});

describe('editarVenda (M2)', () => {
  it('a edição de uma venda que outro aparelho cancelou é recusada', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    expect((await a.sessao.casosDeUso.vendas.cancelar(id)).ok).toBe(true);
    const r = await b.sessao.casosDeUso.vendas.editar(id, edicao({ observacoes: 'mudou' }));
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.canceladaNaoEdita');
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ status: 'cancelada', observacoes: '' });
  });

  it('conflito de versão (M2): edição com versaoEsperada desatualizada é recusada', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    expect(await a.sessao.casosDeUso.vendas.editar(id, edicao({ observacoes: 'primeira' }))).toEqual({
      ok: true,
      valor: undefined,
    });
    const r = await b.sessao.casosDeUso.vendas.editar(id, edicao({ observacoes: 'segunda', versaoEsperada: 1 }));
    expect(r.ok ? null : r.erro.codigo).toBe('concorrencia.conflito');
    expect(await a.ler(`${LOJA}/Vendas/${id}`)).toMatchObject({ observacoes: 'primeira', versao: 2 });
  });

  it('a edição relê a venda gravada e aplica a diferença no depósito original', async () => {
    const { id, noServidor } = await registrar(a);
    await noServidor;
    const editada = edicao({ linhas: [{ produtoId: 'p1', nome: 'Botton', quantidade: 3, precoCentavos: 500 }] });
    expect((await b.sessao.casosDeUso.vendas.editar(id, editada)).ok).toBe(true);
    expect(await a.ler(`${EMPRESA}/Estoques/d1`)).toMatchObject({ porVariante: { p1: 1, p2: 5 } });
    expect(await a.ler(`${EMPRESA}/Auditoria/Venda-${id}-2`)).toMatchObject({ evento: 'VendaEditada' });
  });
});
