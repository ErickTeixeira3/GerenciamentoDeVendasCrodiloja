import { describe, expect, it, vi } from 'vitest';

import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { APP_VERSAO_DOS_TESTES, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { criarRepositorioBaseV1 } from '@plataforma/infra/repositorioBaseV1';
import { declararColecao } from '@plataforma/registros/colecoes';
import { COLECAO_DE_VENDAS } from '../colecoes';
import { criarRegistroDeContribuidoresDoLote } from './contribuidores';
import type { DependenciasDeVendas } from './dependencias';
import { editarVendaV1 } from './editarVenda';

const PRODUTOS = declararColecao('empresa', 'Produtos', { dono: 'catalogo' });
const RESUMOS = declararColecao('loja', 'Resumos', { dono: 'relatorios' });
const ORIGINAL = {
  depositoId: 'd1',
  valorTotal: 30,
  desconto: 0,
  formaPagamento: 'pix',
  eventoNome: 'Feira',
  excluido: false,
  historicoLogs: [{ acao: 'CRIACAO' }],
  itens: [
    { produtoId: 'p1', nome: 'Brinco', quantidade: 2, precoUnitario: 10 },
    { produtoId: 'p2', nome: 'Anel', quantidade: 1, precoUnitario: 10 },
  ],
};

function preparar() {
  const tudo = criarContextoEmMemoria([COLECAO_DE_VENDAS, PRODUTOS, RESUMOS]);
  const recebidos: string[] = [];
  const deps: DependenciasDeVendas = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    vendas: criarRepositorioBaseV1('loja/Vendas', tudo.ctx),
    produtos: criarRepositorioBaseV1('empresa/Produtos', tudo.ctx),
    contribuidores: criarRegistroDeContribuidoresDoLote().registrar('resumoDeTeste', {
      contribuir: (_e, escritas) => escritas.incrementar({ colecao: 'loja/Resumos', id: 'dia' }, { edicoes: 1 }),
    }),
    assinantes: criarRegistroDeAssinantes().registrar('avisoDeTeste', {
      tipos: ['VendaEditada'],
      reagir: (e) => recebidos.push(e.agregadoId),
    }),
    aoFalharAssinante: vi.fn<DependenciasDeVendas['aoFalharAssinante']>(),
    appVersao: APP_VERSAO_DOS_TESTES,
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    relogio: tudo.relogio,
  };
  tudo.banco.semear('Produtos/p1', { estoque: 8, estoquePorDeposito: { d1: 2 } });
  tudo.banco.semear('Produtos/p2', { estoque: 6 });
  tudo.banco.semear('Produtos/p3', { estoque: 5, estoquePorDeposito: { d1: 5 } });
  tudo.banco.semear('Resumos/dia', { edicoes: 0 });
  tudo.banco.semear('Vendas/v1', ORIGINAL);
  return { ...tudo, deps, recebidos };
}

describe('editarVendaV1 (M2)', () => {
  it('grava a venda editada com o que mudou e aplica a diferença no depósito original', async () => {
    const { banco, deps, recebidos } = preparar();
    const editada = {
      valorTotal: 35,
      desconto: 5,
      formaPagamento: 'dinheiro',
      eventoNome: 'Loja',
      observacoes: 'brinde',
      itens: [
        { produtoId: 'p1', nome: 'Brinco', quantidade: 1, precoUnitario: 10 },
        { produtoId: 'p3', nome: 'Colar', quantidade: 3, precoUnitario: 10 },
        { produtoId: 'sumiu', nome: 'X', quantidade: 1, precoUnitario: 1 },
      ],
    };
    expect(await editarVendaV1(deps, 'v1', editada)).toEqual({ ok: true, valor: undefined });
    const venda = banco.ler('Vendas/v1');
    expect(venda).toMatchObject({ ...editada, depositoId: 'd1', atualizadoPor: 'u1@teste.local' });
    expect(venda?.['historicoLogs']).toEqual([
      { acao: 'CRIACAO' },
      expect.objectContaining({
        acao: 'EDICAO',
        detalhes:
          'Venda editada (total: R$ 30,00 -> R$ 35,00 | desconto: R$ 0,00 -> R$ 5,00 | pagamento: pix -> dinheiro | ' +
          'origem: Feira -> Loja | itens alterados)',
        alteracoes: expect.objectContaining({
          itens: {
            de: '2x Brinco (R$ 10,00), 1x Anel (R$ 10,00)',
            para: '1x Brinco (R$ 10,00), 3x Colar (R$ 10,00), 1x X (R$ 1,00)',
          },
        }),
      }),
    ]);
    // p1: devolve 1 (incremento); p2: devolve 1 (sem entrada: total legado + 1, A1); p3: baixa 3; "sumiu" fica de fora
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 9, estoquePorDeposito: { d1: 3 } });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 7, estoquePorDeposito: { d1: 7 } });
    expect(banco.ler('Produtos/p3')).toMatchObject({ estoque: 2, estoquePorDeposito: { d1: 2 } });
    expect(banco.ler('Produtos/sumiu')).toBeNull();
    expect(banco.ler('Resumos/dia')).toEqual({ edicoes: 1 });
    expect(recebidos).toEqual(['v1']);
  });

  it('a venda cancelada não pode mais ser editada, e nada é gravado', async () => {
    const { banco, deps, recebidos } = preparar();
    banco.semear('Vendas/v1', { ...ORIGINAL, excluido: true, cancelada: true });
    const r = await editarVendaV1(deps, 'v1', { ...ORIGINAL, itens: [] });
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.canceladaNaoEdita');
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 8 });
    expect(banco.ler('Vendas/v1')?.['historicoLogs']).toEqual([{ acao: 'CRIACAO' }]);
    expect(recebidos).toEqual([]);
  });

  it('sem mudança, só o histórico; venda inexistente e sem rede são recusadas', async () => {
    const { banco, deps } = preparar();
    await editarVendaV1(deps, 'v1', { ...ORIGINAL, depositoId: 'd9' });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 8 });
    expect(((banco.ler('Vendas/v1')?.['historicoLogs'] ?? []) as unknown[]).at(-1)).toMatchObject({
      detalhes: 'Venda editada',
    });
    const r = await editarVendaV1(deps, 'nao-existe', ORIGINAL);
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.naoEncontrada');
    banco.definirConexao(false);
    const semRede = await editarVendaV1(deps, 'v1', ORIGINAL);
    expect(semRede.ok ? null : semRede.erro.codigo).toBe('rede.indisponivel');
  });
});
