import { describe, expect, it, vi } from 'vitest';

import { SEM_CONTAGEM_DE_USO } from '@plataforma/aplicacao/portas';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { AGORA_DOS_TESTES, APP_VERSAO_DOS_TESTES, criarContextoEmMemoria } from '@plataforma/infra/contextoEmMemoria';
import { criarRepositorioBaseV1 } from '@plataforma/infra/repositorioBaseV1';
import { declararColecao } from '@plataforma/registros/colecoes';
import { COLECAO_DE_VENDAS } from '../colecoes';
import { cancelarVendaV1 } from './cancelarVenda';
import { criarRegistroDeContribuidoresDoLote } from './contribuidores';
import type { DependenciasDeVendas } from './dependencias';

const PRODUTOS = declararColecao('empresa', 'Produtos', { dono: 'catalogo' });
const RESUMOS = declararColecao('loja', 'Resumos', { dono: 'relatorios' });
const EM = AGORA_DOS_TESTES.toISOString();

function preparar() {
  const tudo = criarContextoEmMemoria([COLECAO_DE_VENDAS, PRODUTOS, RESUMOS]);
  const recebidos: string[] = [];
  const deps: DependenciasDeVendas = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    vendas: criarRepositorioBaseV1('loja/Vendas', tudo.ctx),
    produtos: criarRepositorioBaseV1('empresa/Produtos', tudo.ctx),
    contribuidores: criarRegistroDeContribuidoresDoLote().registrar('resumoDeTeste', {
      contribuir: (evento, escritas) => escritas.incrementar({ colecao: 'loja/Resumos', id: 'dia' }, { vendas: -1 }),
    }),
    assinantes: criarRegistroDeAssinantes().registrar('avisoDeTeste', {
      tipos: ['VendaCancelada', 'EstoqueAjustado'],
      reagir: (e) => recebidos.push(`${e.tipo}:${e.agregadoId}`),
    }),
    aoFalharAssinante: vi.fn<DependenciasDeVendas['aoFalharAssinante']>(),
    appVersao: APP_VERSAO_DOS_TESTES,
    contadorDeUso: SEM_CONTAGEM_DE_USO,
    relogio: tudo.relogio,
  };
  tudo.banco.semear('Produtos/p1', { estoque: 8, estoquePorDeposito: { d1: 2 } });
  tudo.banco.semear('Produtos/p2', { estoque: 6 });
  tudo.banco.semear('Resumos/dia', { vendas: 3 });
  tudo.banco.semear('Vendas/v1', {
    depositoId: 'd1',
    valorTotal: 30,
    excluido: false,
    historicoLogs: [{ acao: 'CRIACAO' }],
    itens: [
      { produtoId: 'p1', quantidade: 2 },
      { produtoId: 'p2', quantidade: 1 },
      { produtoId: 'sumiu', quantidade: 1 },
      { produtoId: 'p1', quantidade: 0 },
      { produtoId: '', quantidade: 1 },
    ],
  });
  return { ...tudo, deps, recebidos };
}

describe('cancelarVendaV1 (M1)', () => {
  it('exclusão lógica com histórico, estorno por item no depósito da venda e evento por estorno', async () => {
    const { banco, deps, recebidos } = preparar();
    expect(await cancelarVendaV1(deps, 'v1')).toEqual({ ok: true, valor: undefined });
    expect(banco.ler('Vendas/v1')).toMatchObject({
      excluido: true,
      cancelada: true,
      excluidoEm: AGORA_DOS_TESTES,
      excluidoPor: 'u1@teste.local',
      excluidoPorUid: 'u1',
      atualizadoPor: 'u1@teste.local',
      historicoLogs: [
        { acao: 'CRIACAO' },
        {
          acao: 'CANCELAMENTO',
          por: 'u1@teste.local',
          uid: 'u1',
          em: EM,
          detalhes: 'Venda cancelada/excluída em tela (estoque estornado, registro mantido no banco)',
        },
      ],
    });
    // p1 tem entrada no depósito: incremento; p2 não tem: total legado + quantidade (A1, como hoje)
    expect(banco.ler('Produtos/p1')).toMatchObject({
      estoque: 10,
      estoquePorDeposito: { d1: 4 },
      historicoLogs: [
        {
          acao: 'ESTORNO_VENDA',
          detalhes: 'Estorno de +2 un. por cancelamento de venda (v1)',
          alteracoes: { vendaId: 'v1', quantidadeEstornada: 2 },
        },
      ],
    });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 7, estoquePorDeposito: { d1: 7 } });
    expect(banco.ler('Resumos/dia')).toEqual({ vendas: 2 });
    expect(recebidos).toEqual(['VendaCancelada:v1', 'EstoqueAjustado:p1', 'EstoqueAjustado:p2']);
  });

  it('a venda já cancelada é recusada sem gravar nada (clique duplo ou outro aparelho)', async () => {
    const { banco, deps, recebidos } = preparar();
    await cancelarVendaV1(deps, 'v1');
    const r = await cancelarVendaV1(deps, 'v1');
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.jaCancelada');
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 10 });
    expect(recebidos).toHaveLength(3);
  });

  it('venda que não existe e venda sem depósito', async () => {
    const { banco, deps } = preparar();
    const r = await cancelarVendaV1(deps, 'nao-existe');
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.naoEncontrada');
    banco.semear('Vendas/v2', { itens: [{ produtoId: 'p2', quantidade: 3 }] });
    await cancelarVendaV1(deps, 'v2');
    expect(banco.ler('Produtos/p2')).toEqual(expect.objectContaining({ estoque: 9 }));
    expect(banco.ler('Produtos/p2')?.['estoquePorDeposito']).toBeUndefined();
    banco.semear('Vendas/v3', {});
    expect((await cancelarVendaV1(deps, 'v3')).ok).toBe(true);
  });

  it('sem rede, recusa (a transação precisa do servidor), como hoje', async () => {
    const { banco, deps } = preparar();
    banco.definirConexao(false);
    const r = await cancelarVendaV1(deps, 'v1');
    expect(r.ok ? null : r.erro.codigo).toBe('rede.indisponivel');
    expect(banco.ler('Vendas/v1')).toMatchObject({ excluido: false });
  });
});
