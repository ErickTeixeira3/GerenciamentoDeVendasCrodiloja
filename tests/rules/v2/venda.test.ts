// O lote da venda nas regras v2 (F6-T06.b; plano §4.6 e §5.5; D-43, D-68, D-74): a venda, o saldo do depósito, o
// resumo do dia, o uso do mês e a auditoria `Venda-{id}-1` andam juntos. As duas brechas do protótipo (R-0121) estão
// fechadas: o lote não incrementa o `Uso` de outro mês nem o `Resumo` de outro dia citando a mesma venda, porque a
// auditoria guarda o dia da venda no fuso da loja e cada contador confere a própria chave contra ele. O
// `estoqueDelta` tem um teto (`TETO_DO_ESTOQUE_DELTA`), conferido sem laço.
import { doc, increment, serverTimestamp, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { TETO_DO_ESTOQUE_DELTA } from '@plataforma/infra/esquemas/plataforma';

import { carrinho, diaDaLoja, gravarAlteracaoDaVenda, gravarLoteDaVenda, ITENS_DA_MAIOR_VENDA } from './loteDaVenda';
import { op, REGISTRADA_ONTEM, sementeDasOperacoes, VENDA_DA_SEMENTE } from './operacoes';
import {
  A,
  banco,
  conferir,
  encerrarAmbiente,
  GERENTE_LOJA,
  INATIVO,
  iniciarAmbiente,
  L1,
  ler,
  semear,
  VENDEDOR,
  VENDEDOR_B,
  VENDEDOR_L2,
} from './suporte';

const hoje = new Date();
const DIA = diaDaLoja(hoje);
const vender = (uid: string, o: Partial<Parameters<typeof gravarLoteDaVenda>[1]> = {}) =>
  gravarLoteDaVenda(banco(uid), { uid, vendaId: 'v1', itens: carrinho(2), ...o });

beforeAll(() => iniciarAmbiente('venda'));
afterAll(() => encerrarAmbiente());
beforeEach(() => semear(sementeDasOperacoes()));

describe('registrar a venda', () => {
  it('a maior venda real e a do teto passam; acima do teto, o lote é negado', async () => {
    expect(TETO_DO_ESTOQUE_DELTA).toBeGreaterThanOrEqual(ITENS_DA_MAIOR_VENDA);
    await conferir(
      'maior venda real',
      true,
      vender(VENDEDOR, { vendaId: 'v7', itens: carrinho(ITENS_DA_MAIOR_VENDA) }),
    );
    await conferir('no teto', true, vender(VENDEDOR, { vendaId: 'vt', itens: carrinho(TETO_DO_ESTOQUE_DELTA) }));
    await conferir(
      'acima do teto',
      false,
      vender(VENDEDOR, { vendaId: 'vx', itens: carrinho(TETO_DO_ESTOQUE_DELTA + 1) }),
    );
  });

  it('F11-T02 (D-88): a venda de 11 pares, acima do teto antigo (10), passa', async () => {
    await conferir('11 pares', true, vender(VENDEDOR, { vendaId: 'v11', itens: carrinho(11) }));
  });

  it('o lote grava o saldo, o resumo e o uso com os valores certos', async () => {
    await conferir('venda', true, vender(VENDEDOR, { itens: carrinho(3) }));
    const resumo = await ler(VENDEDOR, `Empresas/${A}/Lojas/${L1}/Resumos/${DIA}`);
    expect(resumo.data()?.['vendas']).toBe(1);
  });

  it('F11-T06: o resumo na schemaVersao 3, com o "sem regra", e o do app anterior (2, sem ele) são aceitos', async () => {
    await conferir('formato 3', true, vender(VENDEDOR, { vendaId: 'v3', formatoDoResumo: 3 }));
    const resumo = await ler(VENDEDOR, `Empresas/${A}/Lojas/${L1}/Resumos/${DIA}`);
    expect(resumo.data()).toMatchObject({ schemaVersao: 3, semRegraCentavos: expect.any(Number) });
    await conferir('formato 2', true, vender(VENDEDOR, { vendaId: 'v2', formatoDoResumo: 2 }));
  });

  it('brecha 1: o uso de outro mês, citando a mesma venda, é negado', async () => {
    await conferir('outro mês', false, vender(VENDEDOR, { mesDoUso: '2001-01' }));
    await conferir('somar 2', false, vender(VENDEDOR, { incrementoDoUso: 2 }));
  });

  it('brecha 2: o resumo de outro dia, citando a mesma venda, é negado', async () => {
    await conferir('outro dia', false, vender(VENDEDOR, { diaDoResumo: '2001-01-01' }));
  });

  it('o dia da auditoria precisa ser o da venda no fuso da loja', async () => {
    await conferir('dia errado', false, vender(VENDEDOR, { diaDaAuditoria: '2001-01-01' }));
  });

  it('o saldo muda exatamente pelo estoqueDelta da auditoria', async () => {
    await conferir('delta diferente', false, vender(VENDEDOR, { deltaNoEstoque: (i) => -i.quantidade - 1 }));
    await conferir('sem baixa', false, vender(VENDEDOR, { deltaNoEstoque: () => 0 }));
  });

  it('o contador não muda sem a venda; a venda não se repete', async () => {
    await conferir('sem a venda', false, vender(VENDEDOR, { sem: ['venda'] }));
    await conferir('sem a auditoria', false, vender(VENDEDOR, { sem: ['auditoria'] }));
    await conferir('sem o uso', false, vender(VENDEDOR, { sem: ['uso'] }));
    await conferir('primeira', true, vender(VENDEDOR));
    await conferir('reenvio', false, vender(VENDEDOR));
  });

  it('a venda no futuro (relógio do aparelho adiantado) é negada', async () => {
    const amanha = new Date(Date.now() + 86_400_000);
    await conferir('futuro', false, vender(VENDEDOR, { registradaEm: amanha }));
  });

  it('quem não vende na loja é negado: outra loja, outra empresa, inativo', async () => {
    await conferir('outra loja', false, vender(VENDEDOR_L2));
    await conferir('outra empresa', false, vender(VENDEDOR_B));
    await conferir('o da outra empresa na própria loja', true, vender(VENDEDOR_B, { empresaId: 'emp-b' }));
    await conferir('inativo', false, vender(INATIVO));
  });

  it('ninguém apaga o resumo nem o grava por fora do lote', async () => {
    await conferir('venda', true, vender(VENDEDOR));
    const ref = doc(banco(GERENTE_LOJA), `Empresas/${A}/Lojas/${L1}/Resumos/${DIA}`);
    await conferir(
      'mudar o total',
      false,
      setDoc(ref, { totalCentavos: increment(1), atualizadoEm: serverTimestamp() }, { merge: true }),
    );
  });
});

describe('editar e cancelar a venda', () => {
  const alterar = (uid: string, o: Partial<Parameters<typeof gravarAlteracaoDaVenda>[1]> = {}) =>
    gravarAlteracaoDaVenda(banco(uid), {
      uid,
      vendaId: VENDA_DA_SEMENTE,
      versaoAntes: 1,
      registradaEm: REGISTRADA_ONTEM,
      ...o,
    });

  it('editar: a venda, a auditoria e o resumo do dia da venda (vendas igual)', async () => {
    await conferir('editar', true, alterar(VENDEDOR));
  });

  it('editar: o que identifica a venda não muda', async () => {
    await conferir('registradaEm', false, alterar(VENDEDOR, { mudancas: { registradaEm: serverTimestamp() } }));
    await conferir('vendedor', false, alterar(VENDEDOR, { mudancas: { vendedorUid: 'outro' } }));
  });

  it('editar: o resumo é o do dia da venda, e vendas não muda', async () => {
    await conferir('resumo de hoje', false, alterar(VENDEDOR, { diaDoResumo: DIA, diaDaAuditoria: DIA }));
    await conferir('somar 1', false, alterar(VENDEDOR, { vendasNoResumo: 1 }));
  });

  it('cancelar: devolve o estoque, tira 1 do resumo do dia e não se repete', async () => {
    await conferir('cancelar', true, alterar(VENDEDOR, { cancelar: true, devolucao: { 'var-1': 1 } }));
    await conferir(
      'cancelar de novo',
      false,
      alterar(VENDEDOR, { versaoAntes: 2, cancelar: true, devolucao: { 'var-1': 1 } }),
    );
  });

  it('F11-T06: o "sem regra" do resumo é inteiro, e negativo não barra a edição (transição antes do recálculo)', async () => {
    await conferir('fração', false, alterar(VENDEDOR, { semRegraNoResumo: 0.5 }));
    await conferir('negativo', true, alterar(VENDEDOR, { semRegraNoResumo: -1 }));
  });

  it('cancelar: o resumo não desce 2', async () => {
    await conferir('menos 2', false, alterar(VENDEDOR, { cancelar: true, vendasNoResumo: -2 }));
  });

  it('o vendedor de outra loja não edita nem cancela', async () => {
    await conferir('editar', false, alterar(VENDEDOR_L2));
    await conferir('cancelar', false, alterar(VENDEDOR_L2, { cancelar: true }));
  });
});

describe('estoque fora da venda (R-0130)', () => {
  it('ajuste avulso e reposição até o teto passam; acima do teto, negada', async () => {
    await conferir('ajuste', true, op.ajustarEstoque(VENDEDOR));
    await conferir('reposição no teto', true, op.reporEstoque(VENDEDOR, TETO_DO_ESTOQUE_DELTA));
    await conferir('acima do teto', false, op.reporEstoque(VENDEDOR, TETO_DO_ESTOQUE_DELTA + 1, L1, 'rep-2'));
  });

  it('o vendedor de outra loja não mexe no depósito da loja 1', async () => {
    await conferir('ajuste', false, op.ajustarEstoque(VENDEDOR_L2, L1));
    await conferir('pela própria loja', false, op.ajustarEstoque(VENDEDOR_L2, 'loja-2'));
  });
});
