import { describe, expect, it } from 'vitest';

import { aguardarAvisos, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { criarRepositorioBaseV1 } from '@plataforma/infra/repositorioBaseV1';
import { declararColecao } from '@plataforma/registros/colecoes';
import { COLECAO_DE_DEPOSITOS, DEPOSITOS } from '../colecoes';
import {
  ajustarEstoqueV1,
  definirEstoqueV1,
  ITENS_POR_LOTE_DA_REPOSICAO,
  reporEstoqueV1,
  type DependenciasDoEstoque,
} from './ajustesDeEstoque';

const PRODUTOS = declararColecao('empresa', 'Produtos', { dono: 'catalogo' });
const OK = { ok: true, valor: undefined };

function preparar() {
  const tudo = criarContextoEmMemoria([PRODUTOS, COLECAO_DE_DEPOSITOS]);
  const deps: DependenciasDoEstoque = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    produtos: criarRepositorioBaseV1('empresa/Produtos', tudo.ctx),
    depositos: criarRepositorioBaseV1(DEPOSITOS, tudo.ctx),
  };
  tudo.banco.semear('Produtos/p1', { estoque: 8, estoquePorDeposito: { d1: 2 } });
  tudo.banco.semear('Produtos/p2', { estoque: 6 });
  return { ...tudo, deps };
}

const ultimoLog = (doc: Readonly<Record<string, unknown>> | null) =>
  ((doc?.['historicoLogs'] ?? []) as Record<string, unknown>[]).at(-1);

describe('definirEstoqueV1 (EST-*)', () => {
  it('no depósito: grava o número e soma ao total a diferença para o que a tela mostrava', async () => {
    const { banco, deps } = preparar();
    expect(await definirEstoqueV1(deps, { produtoId: 'p1', novo: 5, depositoId: 'd1', estoqueNaTela: 2 })).toEqual(OK);
    expect(banco.ler('Produtos/p1')).toMatchObject({
      estoque: 11,
      estoquePorDeposito: { d1: 5 },
      atualizadoPor: 'u1@teste.local',
    });
    expect(ultimoLog(banco.ler('Produtos/p1'))).toMatchObject({
      acao: 'ESTOQUE_MANUAL',
      detalhes: 'Estoque definido manualmente para 5 (depósito: d1)',
    });
  });

  it('no depósito, sem o número da tela: o total não muda', async () => {
    const { banco, deps } = preparar();
    await definirEstoqueV1(deps, { produtoId: 'p1', novo: 5, depositoId: 'd1', estoqueNaTela: null });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 8, estoquePorDeposito: { d1: 5 } });
  });

  it('sem depósito ou em "todos": grava o total', async () => {
    const { banco, deps } = preparar();
    await definirEstoqueV1(deps, { produtoId: 'p2', novo: 9, depositoId: null, estoqueNaTela: 6 });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 9 });
    await definirEstoqueV1(deps, { produtoId: 'p1', novo: 1, depositoId: 'all', estoqueNaTela: 8 });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 1, estoquePorDeposito: { d1: 2 } });
  });

  it('produto que não existe: falha sem gravar', async () => {
    const { banco, deps } = preparar();
    const r = await definirEstoqueV1(deps, { produtoId: 'sumiu', novo: 1, depositoId: null, estoqueNaTela: null });
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
    expect(banco.ler('Produtos/sumiu')).toBeNull();
  });
});

describe('ajustarEstoqueV1 (EST-*; M3)', () => {
  it('depósito com entrada: incremento no depósito e no total', async () => {
    const { banco, deps } = preparar();
    const r = await ajustarEstoqueV1(deps, {
      produtoId: 'p1',
      delta: -1,
      depositoId: 'd1',
      estoqueNaTela: 2,
      temEntrada: true,
    });
    expect(r).toEqual(OK);
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 7, estoquePorDeposito: { d1: 1 } });
    expect(ultimoLog(banco.ler('Produtos/p1'))).toMatchObject({
      acao: 'AJUSTE_ESTOQUE',
      detalhes: 'Ajuste rápido de estoque (-1)',
    });
  });

  it('depósito sem entrada: a base que a tela mostra + delta (M3, como hoje)', async () => {
    const { banco, deps } = preparar();
    await ajustarEstoqueV1(deps, { produtoId: 'p2', delta: 2, depositoId: 'd1', estoqueNaTela: 6, temEntrada: false });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 8, estoquePorDeposito: { d1: 8 } });
    await ajustarEstoqueV1(deps, {
      produtoId: 'p1',
      delta: 1,
      depositoId: 'd2',
      estoqueNaTela: null,
      temEntrada: false,
    });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 9, estoquePorDeposito: { d1: 2, d2: 1 } });
  });

  it('sem a informação da entrada: lê o produto no cache do aparelho', async () => {
    const { banco, deps } = preparar();
    // p1 tem entrada em d1: incremento
    await ajustarEstoqueV1(deps, {
      produtoId: 'p1',
      delta: 3,
      depositoId: 'd1',
      estoqueNaTela: null,
      temEntrada: null,
    });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 11, estoquePorDeposito: { d1: 5 } });
    // p2 não tem entrada nem base da tela: a base é o total do produto
    await ajustarEstoqueV1(deps, {
      produtoId: 'p2',
      delta: 1,
      depositoId: 'd1',
      estoqueNaTela: null,
      temEntrada: null,
    });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 7, estoquePorDeposito: { d1: 7 } });
    // com a base da tela, ela vale
    banco.semear('Produtos/p3', { estoque: 'x' });
    await ajustarEstoqueV1(deps, { produtoId: 'p3', delta: 1, depositoId: 'd1', estoqueNaTela: 4, temEntrada: null });
    expect(banco.ler('Produtos/p3')?.['estoquePorDeposito']).toEqual({ d1: 5 });
  });

  it('produto fora do cache, sem a base: parte de zero; o envio recusa o produto que não existe', async () => {
    const { banco, deps } = preparar();
    banco.semear('Produtos/p4', { estoque: 'x' });
    await ajustarEstoqueV1(deps, {
      produtoId: 'p4',
      delta: 2,
      depositoId: 'd1',
      estoqueNaTela: null,
      temEntrada: null,
    });
    expect(banco.ler('Produtos/p4')?.['estoquePorDeposito']).toEqual({ d1: 2 });
    const r = await ajustarEstoqueV1(deps, {
      produtoId: 'sumiu',
      delta: 1,
      depositoId: 'd1',
      estoqueNaTela: null,
      temEntrada: null,
    });
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
  });

  it('sem depósito: só o total', async () => {
    const { banco, deps } = preparar();
    await ajustarEstoqueV1(deps, { produtoId: 'p1', delta: -2, depositoId: null, estoqueNaTela: 8, temEntrada: null });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 6, estoquePorDeposito: { d1: 2 } });
  });

  it('sem rede: grava no aparelho e só confirma quando a conexão volta', async () => {
    const { banco, deps } = preparar();
    banco.definirConexao(false);
    let confirmado = false;
    const r = ajustarEstoqueV1(deps, {
      produtoId: 'p1',
      delta: 1,
      depositoId: null,
      estoqueNaTela: 8,
      temEntrada: null,
    });
    void r.then(() => (confirmado = true));
    await aguardarAvisos();
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 9 });
    expect(confirmado).toBe(false);
    banco.definirConexao(true);
    expect(await r).toEqual(OK);
  });
});

describe('reporEstoqueV1 (EST-*)', () => {
  it('ignora item sem produto e quantidade inválida ou zero; soma no depósito com entrada', async () => {
    const { banco, deps } = preparar();
    const r = await reporEstoqueV1(
      deps,
      [
        { produtoId: 'p1', quantidade: '3', currentDepositStock: 2, hasExplicitDepositStock: true },
        { produtoId: '', quantidade: 1 },
        { produtoId: 'p2', quantidade: 'abc' },
        { produtoId: 'p2', quantidade: 0 },
      ],
      'd1',
    );
    expect(r).toEqual(OK);
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 11, estoquePorDeposito: { d1: 5 } });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 6 });
    expect(ultimoLog(banco.ler('Produtos/p1'))).toMatchObject({
      acao: 'REPOSICAO_LOTE',
      detalhes: 'Reposição em lote (+3 un.)',
    });
  });

  it('depósito sem entrada própria: grava o número que a tela mostrava + quantidade', async () => {
    const { banco, deps } = preparar();
    await reporEstoqueV1(
      deps,
      [
        { produtoId: 'p2', quantidade: 4, currentDepositStock: 6, hasExplicitDepositStock: false },
        { produtoId: 'p1', quantidade: 1, currentDepositStock: null, hasExplicitDepositStock: false },
      ],
      'd1',
    );
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 10, estoquePorDeposito: { d1: 10 } });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 9, estoquePorDeposito: { d1: 3 } });
  });

  it('sem depósito ou em "todos": só o total', async () => {
    const { banco, deps } = preparar();
    await reporEstoqueV1(deps, [{ produtoId: 'p1', quantidade: 2 }], null);
    await reporEstoqueV1(deps, [{ produtoId: 'p1', quantidade: 1 }], 'all');
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 11, estoquePorDeposito: { d1: 2 } });
  });

  it(`acima de ${ITENS_POR_LOTE_DA_REPOSICAO} itens: vários lotes, todos confirmados (o lote único estourava em 500)`, async () => {
    const { banco, deps } = preparar();
    const total = ITENS_POR_LOTE_DA_REPOSICAO * 2 + 5;
    for (let i = 0; i < total; i++) banco.semear(`Produtos/q${i}`, { estoque: 0 });
    const itens = Array.from({ length: total }, (_, i) => ({ produtoId: `q${i}`, quantidade: 1 }));
    const lotes: number[] = [];
    const unidade = deps.unidadeDeTrabalho;
    const contando: DependenciasDoEstoque = {
      ...deps,
      unidadeDeTrabalho: {
        ...unidade,
        lote: () => {
          lotes.push(0);
          return unidade.lote();
        },
      },
    };
    expect(await reporEstoqueV1(contando, itens, null)).toEqual(OK);
    expect(lotes).toHaveLength(3);
    expect(banco.ler(`Produtos/q${total - 1}`)).toMatchObject({ estoque: 1 });
  });

  it('um lote recusado: devolve o erro dele', async () => {
    const { banco, deps } = preparar();
    const r = await reporEstoqueV1(
      deps,
      [
        { produtoId: 'p1', quantidade: 1 },
        { produtoId: 'sumiu', quantidade: 1 },
      ],
      null,
    );
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 8 });
  });

  it('a confirmação de um lote enviado falha: devolve o erro dela', async () => {
    const { deps } = preparar();
    const falha = { ok: false as const, erro: { codigo: 'rede.indisponivel' } };
    const unidade = deps.unidadeDeTrabalho;
    const recusando: DependenciasDoEstoque = {
      ...deps,
      unidadeDeTrabalho: {
        ...unidade,
        lote: () => {
          const lote = unidade.lote();
          return {
            ...lote,
            enviar: () => ({ ok: true, valor: { noServidor: Promise.resolve(falha) } }),
          } as typeof lote;
        },
      },
    };
    const r = await reporEstoqueV1(recusando, [{ produtoId: 'p1', quantidade: 1 }], null);
    expect(r).toBe(falha);
  });

  it('lista vazia: sucesso sem lote', async () => {
    const { deps } = preparar();
    expect(await reporEstoqueV1(deps, [], 'd1')).toEqual(OK);
  });
});
