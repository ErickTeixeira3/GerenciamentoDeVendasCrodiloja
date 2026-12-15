// Reversão da virada (F6-T08; plano §6.1) sobre a raiz sintética migrada: vendas novas e mudadas no modelo novo e
// movimentos de estoque voltam para a raiz no formato v1 da R4. Sem rede e sem dado real (R-0017).
import { describe, expect, it } from 'vitest';
import { raizSintetica, TITULAR, GERENTE } from '../../../tests/suporte/raizSintetica';
import { MIGRACOES } from '../migracoes/index';
import { criarContexto } from './contexto';
import { configDaEmpresa } from './empresas';
import { prepararFotos } from './fotos';
import { juntarGerados } from './plano';
import {
  ACAO_DA_REVERSAO,
  depositoPadraoDaRaiz,
  estoqueV1Depois,
  planejarReversao,
  SEM_DEPOSITO,
  type DocLido,
  type EntradaDaReversao,
} from './reversao';
import { auditoriaDoDescontoV1 } from './reversaoVendas';
import {
  codificar,
  decodificarCampos,
  instante,
  Instante,
  Referencia,
  type CamposRest,
  type Documento,
  type ValorRest,
} from './valores';

const E = 'Empresas/crodiloja';
const L = `${E}/Lojas/principal`;
const LIDO_EM = '2026-12-01T12:00:00.000001Z';
const AGORA = instante('2026-12-20T10:00:00Z');

/** REST com as referências v1 (o `codificar` das migrações as recusa, de propósito). */
const rest = (v: unknown): ValorRest => {
  if (v instanceof Referencia) return { referenceValue: `projects/semente/databases/(default)/documents/${v.caminho}` };
  if (Array.isArray(v)) return { arrayValue: v.length ? { values: v.map(rest) } : {} };
  if (v && typeof v === 'object' && !(v instanceof Instante)) return { mapValue: { fields: campos(v as Documento) } };
  return codificar(v);
};
const campos = (d: Documento): CamposRest => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, rest(v)]));

async function cenario() {
  const raiz = raizSintetica();
  const fotos = await prepararFotos(raiz.colecoes.get('Produtos') ?? [], async () => ({
    miniatura: 'data:image/webp;base64,AAAA',
    largura: 1,
    altura: 1,
  }));
  const ctx = criarContexto(raiz, configDaEmpresa('crodiloja'), { fotos });
  const gerados = juntarGerados(MIGRACOES.map((m) => ({ id: m.id, resultado: m.gerar(ctx) })));
  const v2 = new Map([...gerados].map(([c, g]) => [c, structuredClone(g.dados)]));
  const filhos = (col: string) =>
    [...v2]
      .filter(([c]) => c.startsWith(`${col}/`) && !c.slice(col.length + 1).includes('/'))
      .map(([c, dados]) => ({ id: c.slice(col.length + 1), dados }));
  const lidos = (col: string): Map<string, DocLido> =>
    new Map(
      (raiz.colecoes.get(col) ?? []).map((d) => [
        d.id,
        { dados: d.dados, fields: campos(d.dados), updateTime: LIDO_EM },
      ]),
    );
  const raizVendas = lidos('Vendas');
  const raizProdutos = lidos('Produtos');
  const movimentos: { id: string; dados: Documento }[] = [];
  const entrada = (): EntradaDaReversao => ({
    lojaId: 'principal',
    colecoesDaRaiz: { vendas: 'Vendas', produtos: 'Produtos' },
    raizVendas,
    raizProdutos,
    raizDepositos: (raiz.colecoes.get('Depositos') ?? []).map((d) => ({ id: d.id, dados: d.dados })),
    vendasV2: filhos(`${L}/Vendas`),
    custosDasVendas: new Map(filhos(`${L}/VendasCustos`).map((d) => [d.id, d.dados])),
    custosDosProdutos: new Map(filhos(`${E}/ProdutosCustos`).map((d) => [d.id, d.dados])),
    movimentosV2: [...filhos(`${E}/MovimentosEstoque`), ...movimentos],
    emailDe: (uid) => raiz.contas.find((c) => c.uid === uid)?.email ?? null,
    agora: AGORA,
    execucao: 'crodiloja-20261220T100000Z',
  });
  const venda = (id: string) => v2.get(`${L}/Vendas/${id}`) as Documento;
  /** Venda nova no modelo novo, a partir da v1 migrada (mesmos itens). */
  const novaVenda = (id: string, mudar: Documento = {}) =>
    v2.set(`${L}/Vendas/${id}`, {
      ...structuredClone(venda('v1')),
      legado: false,
      versao: 1,
      appVersao: '2.0.0',
      criadoPorUid: GERENTE,
      atualizadoPorUid: GERENTE,
      vendedorUid: GERENTE,
      criadoEm: instante('2026-12-18T12:00:00Z'),
      atualizadoEm: instante('2026-12-18T12:00:00Z'),
      registradaEm: instante('2026-12-18T11:59:00Z'),
      ...mudar,
    });
  const movimento = (id: string, produtoId: string, depositoId: string, delta: number, uid = TITULAR) =>
    movimentos.push({
      id,
      dados: {
        uid,
        em: instante('2026-12-19T09:00:00Z'),
        schemaVersao: 2,
        produtoId,
        varianteId: produtoId,
        depositoId,
        loteId: null,
        lojaId: 'principal',
        delta,
        tipo: 'AJUSTE',
        motivo: '',
        refId: null,
        registradoEm: instante('2026-12-19T09:00:00Z'),
      },
    });
  return { v2, venda, novaVenda, movimento, entrada, raizVendas, raizProdutos };
}

const escrita = (p: ReturnType<typeof planejarReversao>, caminho: string) => {
  const e = p.escritas.find((x) => x.caminho === caminho);
  if (!e) throw new Error(`sem escrita: ${caminho}`);
  return { ...e, dados: decodificarCampos(e.fields) };
};
const logs = (d: Documento) => d['historicoLogs'] as Documento[];

describe('reversão da virada', () => {
  it('logo depois da migração, não há nada a reverter', async () => {
    const { entrada } = await cenario();
    const p = planejarReversao(entrada());
    expect(p.escritas).toEqual([]);
    expect(p.movimentos).toBe(0);
    expect(p.avisos).toEqual([]);
  });

  it('a venda nova volta completa no formato v1 e baixa o estoque do produto da raiz', async () => {
    const c = await cenario();
    c.novaVenda('nova1');
    const p = planejarReversao(c.entrada());
    expect(p.vendasNovas).toEqual(['nova1']);
    const v = escrita(p, 'Vendas/nova1');
    expect(v.acao).toBe('criar');
    expect(v.dados).toMatchObject({
      origemId: 'ev1',
      eventoId: 'ev1',
      depositoId: 'dep1',
      formaPagamento: 'pix',
      subtotal: 50,
      desconto: 0,
      valorTotal: 50,
      valorLiquido: 50,
      excluido: false,
      criadoPorUid: GERENTE,
      criadoPor: 'usuario2@teste.local',
      appVersao: '2.0.0',
    });
    expect(v.dados['itens']).toEqual([
      // Sem VendasCustos (venda nova), o custo é o do produto hoje (ProdutosCustos).
      expect.objectContaining({ produtoId: 'p1', quantidade: 1, precoUnitario: 50, precoCusto: 20, subtotal: 50 }),
    ]);
    expect(logs(v.dados).map((l) => l['acao'])).toEqual(['CRIACAO', ACAO_DA_REVERSAO]);
    const produto = escrita(p, 'Produtos/p1');
    expect(produto.acao).toBe('sobrescrever');
    expect(produto.updateTime).toBe(LIDO_EM);
    expect(produto.dados).toMatchObject({ estoque: 9, estoquePorDeposito: { dep1: 6, dep2: 3 }, nome: 'Camiseta' });
    // Os campos que não mudam ficam como estavam, inclusive as referências v1.
    expect(produto.dados['colecao']).toBeInstanceOf(Referencia);
    expect(logs(produto.dados).at(-1)).toMatchObject({
      acao: ACAO_DA_REVERSAO,
      alteracoes: { diferencas: { dep1: -1 } },
    });
    expect(p.unidades).toEqual([{ produtoId: 'p1', depositoId: 'dep1', delta: -1 }]);
  });

  it('a venda nova cancelada no modelo novo volta cancelada e não mexe no estoque', async () => {
    const c = await cenario();
    c.novaVenda('nova2', {
      status: 'cancelada',
      versao: 2,
      estoqueAplicado: [],
      cancelamento: { em: instante('2026-12-18T13:00:00Z'), porUid: TITULAR, motivo: 'errada' },
    });
    const p = planejarReversao(c.entrada());
    const v = escrita(p, 'Vendas/nova2');
    expect(v.dados).toMatchObject({
      cancelada: true,
      excluido: true,
      excluidoPorUid: TITULAR,
      motivoCancelamento: 'errada',
    });
    expect(logs(v.dados).map((l) => l['acao'])).toEqual(['CRIACAO', 'CANCELAMENTO', ACAO_DA_REVERSAO]);
    expect(p.unidades).toEqual([]);
  });

  it('a venda antiga cancelada no modelo novo é a da raiz cancelada, e o estoque volta', async () => {
    const c = await cenario();
    Object.assign(c.venda('v3'), {
      versao: 2,
      status: 'cancelada',
      estoqueAplicado: [],
      cancelamento: { em: instante('2026-12-18T13:00:00Z'), porUid: GERENTE, motivo: '' },
      atualizadoEm: instante('2026-12-18T13:00:00Z'),
      atualizadoPorUid: GERENTE,
    });
    const p = planejarReversao(c.entrada());
    expect(p.vendasAlteradas).toEqual(['v3']);
    const v = escrita(p, 'Vendas/v3');
    expect(v.acao).toBe('sobrescrever');
    expect(v.dados).toMatchObject({
      cancelada: true,
      excluido: true,
      excluidoPor: 'usuario2@teste.local',
      valorTotal: 90,
    });
    // A auditoria do desconto e os itens da raiz ficam como estavam.
    expect(v.dados['auditoriaDesconto']).toEqual(c.raizVendas.get('v3')?.dados['auditoriaDesconto']);
    expect(v.dados['itens']).toEqual(c.raizVendas.get('v3')?.dados['itens']);
    expect(p.unidades).toEqual([{ produtoId: 'p1', depositoId: 'dep1', delta: 2 }]);
  });

  it('a venda antiga sem depósito (D-36) cancelada devolve só ao total, como na R4', async () => {
    const c = await cenario();
    Object.assign(c.venda('v2'), {
      versao: 2,
      atualizadoPorUid: TITULAR,
      status: 'cancelada',
      estoqueAplicado: [],
      cancelamento: { em: instante('2026-12-18T13:00:00Z'), porUid: TITULAR, motivo: '' },
    });
    const p = planejarReversao(c.entrada());
    expect(p.unidades).toEqual([{ produtoId: 'p2', depositoId: null, delta: 2 }]);
    const produto = escrita(p, 'Produtos/p2');
    expect(produto.dados['estoque']).toBe(6);
    expect(produto.dados['estoquePorDeposito']).toEqual({});
    expect(logs(produto.dados).at(-1)?.['alteracoes']).toMatchObject({ diferencas: { [SEM_DEPOSITO]: 2 } });
    expect(escrita(p, 'Vendas/v2').dados['depositoId']).toBeUndefined();
  });

  it('a venda antiga editada no modelo novo grava itens, totais e a auditoria do desconto como a edição da R4', async () => {
    const c = await cenario();
    const v1 = c.venda('v1');
    const item = (v1['itens'] as Documento[])[0] as Documento;
    Object.assign(item, {
      quantidade: 3,
      subtotalCentavos: 15000,
      totalCentavos: 14000,
      descontoAlocadoCentavos: 1000,
    });
    Object.assign(v1, {
      versao: 2,
      atualizadoPorUid: TITULAR,
      subtotalCentavos: 15000,
      descontoCentavos: 1000,
      totalCentavos: 14000,
      liquidoCentavos: 14000,
      estoqueAplicado: [{ varianteId: 'p1', depositoId: 'dep1', loteId: null, quantidade: 3 }],
    });
    const p = planejarReversao(c.entrada());
    const v = escrita(p, 'Vendas/v1');
    expect(v.dados).toMatchObject({ subtotal: 150, desconto: 10, valorTotal: 140, criadoPor: 'usuario1@teste.local' });
    expect(v.dados['auditoriaDesconto']).toMatchObject({ natureza: 'MANUAL', valorTotalDesconto: 10 });
    expect(v.dados['itens']).toEqual([
      expect.objectContaining({ produtoId: 'p1', quantidade: 3, subtotal: 150, precoCusto: 4, categoriaId: 'cat1' }),
    ]);
    expect(
      logs(v.dados)
        .map((l) => l['acao'])
        .slice(-2),
    ).toEqual(['EDICAO', ACAO_DA_REVERSAO]);
    expect(p.unidades).toEqual([{ produtoId: 'p1', depositoId: 'dep1', delta: -2 }]);
  });

  it('a venda antiga com versão nova, mas igual à da raiz, não é gravada', async () => {
    const c = await cenario();
    Object.assign(c.venda('v1'), { versao: 2, observacoes: '', atualizadoPorUid: TITULAR });
    const p = planejarReversao(c.entrada());
    expect(p.vendasIguais).toEqual(['v1']);
    expect(p.escritas).toEqual([]);
  });

  it('movimentos do modelo novo somam no depósito; os da migração e os de outra loja ficam de fora', async () => {
    const c = await cenario();
    c.movimento('m1', 'p1', 'dep2', 5);
    c.movimento('m2', 'p1', 'dep2', -1);
    c.movimento('m3', 'p3', 'dep2', 4);
    c.movimento('m4', 'p1', 'dep1', 100, 'migracao');
    c.movimento('m5', 'pNovo', 'dep1', 3);
    c.movimento('m6', 'p1', 'dep2', 50);
    const entrada = c.entrada();
    const m6 = entrada.movimentosV2.find((m) => m.id === 'm6') as { dados: Documento };
    m6.dados['lojaId'] = 'outra';
    const p = planejarReversao(entrada);
    expect(p.movimentos).toBe(4);
    expect(escrita(p, 'Produtos/p1').dados).toMatchObject({ estoque: 14, estoquePorDeposito: { dep1: 7, dep2: 7 } });
    expect(escrita(p, 'Produtos/p3').dados).toMatchObject({
      estoque: 6,
      estoquePorDeposito: { dep1: 1, dep2: 4, dep3: 1 },
    });
    expect(p.avisos).toEqual([expect.stringContaining('Produto pNovo não existe na raiz')]);
  });

  it('replanejar depois de aplicar não acha mais nenhuma venda diferente (verificação)', async () => {
    const c = await cenario();
    c.novaVenda('nova1');
    Object.assign(c.venda('v3'), { versao: 2, status: 'cancelada', estoqueAplicado: [], atualizadoPorUid: TITULAR });
    (c.venda('v3') as Documento)['cancelamento'] = { em: AGORA, porUid: TITULAR, motivo: '' };
    const p = planejarReversao(c.entrada());
    for (const e of p.escritas.filter((x) => x.tipo === 'venda'))
      c.raizVendas.set(e.caminho.split('/')[1] as string, {
        dados: decodificarCampos(e.fields),
        fields: e.fields,
        updateTime: LIDO_EM,
      });
    const depois = planejarReversao(c.entrada());
    expect(depois.escritas).toEqual([]);
    expect([...depois.vendasIguais].sort()).toEqual(['nova1', 'v3']);
  });
});

describe('peças da reversão', () => {
  it('o estoque do depósito sem entrada parte do que a tela da R4 mostra', () => {
    const produto = { estoque: 10, estoquePorDeposito: { dep2: 3 } };
    // Padrão sem entrada: o total menos os outros (7), mais a diferença.
    expect(estoqueV1Depois(produto, [{ depositoId: 'dep1', delta: -2 }], 'dep1')).toEqual({
      estoque: 8,
      estoquePorDeposito: { dep1: 5, dep2: 3 },
    });
    // Outro depósito sem entrada: parte de 0.
    expect(estoqueV1Depois(produto, [{ depositoId: 'dep9', delta: 4 }], 'dep1')).toEqual({
      estoque: 14,
      estoquePorDeposito: { dep2: 3, dep9: 4 },
    });
    expect(estoqueV1Depois({}, [{ depositoId: null, delta: -1 }], null)).toEqual({
      estoque: -1,
      estoquePorDeposito: {},
    });
  });

  it('o depósito padrão da raiz: o marcado, senão o primeiro pelo nome', () => {
    const d = (id: string, dados: Documento) => ({ id, dados });
    expect(depositoPadraoDaRaiz([d('a', { nome: 'B' }), d('b', { nome: 'A', padrao: true })])).toBe('b');
    expect(depositoPadraoDaRaiz([d('a', { nome: 'Zeta' }), d('b', { nome: 'alfa' }), d('c', { excluido: true })])).toBe(
      'b',
    );
    expect(depositoPadraoDaRaiz([])).toBeNull();
  });

  it('a auditoria do desconto da R4 a partir dos ajustes', () => {
    const ajuste = (tipo: string, valorCentavos: number, extra: Documento = {}) => ({
      tipo,
      refId: tipo === 'MANUAL' ? null : 'x',
      nome: tipo,
      config: null,
      baseCentavos: 0,
      valorCentavos,
      automatico: tipo === 'PROMOCAO' || tipo === 'FORMA_PAGAMENTO',
      ...extra,
    });
    const natureza = (ajustes: Documento[], desconto: number) =>
      auditoriaDoDescontoV1({ ajustes, descontoCentavos: desconto })['natureza'];
    expect(natureza([], 0)).toBe('NENHUM');
    expect(natureza([ajuste('PROMOCAO', 100)], 100)).toBe('PROMOCAO_AUTOMATICA');
    expect(natureza([ajuste('FORMA_PAGAMENTO', 100)], 100)).toBe('FORMA_PAGAMENTO');
    expect(natureza([ajuste('PROMOCAO', 50), ajuste('FORMA_PAGAMENTO', 50)], 100)).toBe('COMBINADO');
    expect(natureza([ajuste('DESCONTO_REGRA', 100)], 100)).toBe('REGRA_ORIGEM');
    expect(natureza([ajuste('LEGADO', 100)], 100)).toBe('MANUAL');
    const a = auditoriaDoDescontoV1({
      descontoCentavos: 250,
      origemNome: 'Feira',
      ajustes: [ajuste('MANUAL', 250, { config: { modo: 'percentual', bp: 1250 } })],
    });
    expect(a).toMatchObject({
      valorTotalDesconto: 2.5,
      foiEditadoManualmente: true,
      inputInformado: { tipo: 'pct', valor: 12.5 },
    });
    const f = auditoriaDoDescontoV1({
      descontoCentavos: 300,
      ajustes: [ajuste('FORMA_PAGAMENTO', 300, { config: { modo: 'valor', centavos: 300 } })],
    });
    expect(f['descontoFormaPagamento']).toEqual({ forma: 'x', tipo: 'val', valorConfigurado: 3, descontoCalculado: 3 });
    expect(f['valorCalculadoAutomatico']).toBe(3);
  });
});
