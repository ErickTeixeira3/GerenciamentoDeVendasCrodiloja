import { describe, expect, it, vi } from 'vitest';

import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import {
  aguardarAvisos,
  AGORA_DOS_TESTES,
  APP_VERSAO_DOS_TESTES,
  criarContextoEmMemoria,
} from '@plataforma/infra/contextoEmMemoria';
import { criarRepositorioBaseV1 } from '@plataforma/infra/repositorioBaseV1';
import { declararColecao } from '@plataforma/registros/colecoes';
import type { Registro } from '@plataforma/registros/registro';
import type { AssinanteDeEvento } from '@plataforma/eventos/registros';
import { COLECAO_DE_VENDAS } from '../colecoes';
import { criarRegistroDeContribuidoresDoLote, type ContribuidorDoLoteDeVenda } from './contribuidores';
import type { DependenciasDeVendas } from './dependencias';
import { registrarVendaV1 } from './registrarVenda';

const PRODUTOS = declararColecao('empresa', 'Produtos', { dono: 'catalogo' });
const RESUMOS = declararColecao('loja', 'Resumos', { dono: 'relatorios' });

function preparar(
  extras: {
    contribuidores?: Registro<ContribuidorDoLoteDeVenda>;
    assinantes?: Registro<AssinanteDeEvento>;
  } = {},
) {
  const tudo = criarContextoEmMemoria([COLECAO_DE_VENDAS, PRODUTOS, RESUMOS]);
  const aoFalharAssinante = vi.fn<DependenciasDeVendas['aoFalharAssinante']>();
  const deps: DependenciasDeVendas = {
    unidadeDeTrabalho: tudo.ctx.unidadeDeTrabalho,
    vendas: criarRepositorioBaseV1('loja/Vendas', tudo.ctx),
    produtos: criarRepositorioBaseV1('empresa/Produtos', tudo.ctx),
    contribuidores: extras.contribuidores ?? criarRegistroDeContribuidoresDoLote(),
    assinantes: extras.assinantes ?? criarRegistroDeAssinantes(),
    aoFalharAssinante,
    appVersao: APP_VERSAO_DOS_TESTES,
    // grava o que recebeu, no mesmo lote: se o lote falhar, nada aparece
    contadorDeUso: { contar: (escritas, uso) => escritas.mesclar({ colecao: 'loja/Resumos', id: 'uso' }, { ...uso }) },
    relogio: tudo.relogio,
  };
  tudo.banco.semear('Produtos/p1', { nome: 'Brinco', estoque: 10, estoquePorDeposito: { d1: 4 } });
  tudo.banco.semear('Produtos/p2', { nome: 'Anel', estoque: 7 });
  return { ...tudo, deps, aoFalharAssinante };
}

const VENDA = {
  eventoNome: 'Feira',
  depositoId: 'd1',
  formaPagamento: 'pix',
  subtotal: 30,
  desconto: 5,
  valorTotal: 25,
  auditoriaDesconto: { natureza: 'MANUAL' },
  itens: [
    { produtoId: 'p1', nome: 'Brinco', quantidade: 2 },
    { produtoId: 'p2', nome: 'Anel', quantidade: 1 },
    { produtoId: '', nome: 'Avulso', quantidade: 1 },
  ],
  criadoPor: 'tela@teste.local',
};

describe('registrarVendaV1 (A6)', () => {
  it('grava a venda, a baixa e o histórico num lote só, com o id gerado no aparelho', async () => {
    const { banco, deps } = preparar();
    const r = await registrarVendaV1(deps, VENDA);
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(r.valor.id).toBe('id-1');
    expect(await r.valor.noServidor).toEqual({ ok: true, valor: undefined });
    expect(banco.ler('Vendas/id-1')).toMatchObject({
      ...VENDA,
      excluido: false,
      criadoPor: 'u1@teste.local',
      criadoPorUid: 'u1',
      criadoEm: AGORA_DOS_TESTES,
      // F3-T07: a versão do app, na venda e na entrada do histórico
      appVersao: APP_VERSAO_DOS_TESTES,
      historicoLogs: [
        {
          acao: 'CRIACAO',
          appVersao: APP_VERSAO_DOS_TESTES,
          detalhes: 'Venda criada no PDV (Total: R$ 25,00 | Desc: R$ 5,00 [MANUAL])',
          alteracoes: {
            valorTotal: 25,
            subtotal: 30,
            desconto: 5,
            naturezaDesconto: 'MANUAL',
            formaPagamento: 'pix',
            eventoNome: 'Feira',
          },
        },
      ],
    });
    // p1 tem entrada no depósito: incremento; p2 não tem: total legado − quantidade (A1, como hoje)
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 8, estoquePorDeposito: { d1: 2 } });
    expect(banco.ler('Produtos/p2')).toMatchObject({ estoque: 6, estoquePorDeposito: { d1: 6 } });
    expect(banco.ler('Produtos/p2')).toMatchObject({ atualizadoPor: 'u1@teste.local', atualizadoEm: AGORA_DOS_TESTES });
    expect(banco.ler('Produtos/p2')?.['historicoLogs']).toBeUndefined();
  });

  it('conta a venda em vendasMes no mesmo lote, com a auditoria da venda como operação (D-59, F6-T10.a)', async () => {
    const { banco, deps } = preparar();
    const r = await registrarVendaV1(deps, VENDA);
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(banco.ler('Resumos/uso')).toMatchObject({
      recurso: 'vendasMes',
      quantidade: 1,
      em: AGORA_DOS_TESTES,
      operacao: 'Venda-id-1-1',
    });
  });

  it('sem rede, a venda fica registrada no aparelho e a confirmação chega com a volta da conexão', async () => {
    const { banco, deps } = preparar();
    banco.definirConexao(false);
    const r = await registrarVendaV1(deps, { ...VENDA, depositoId: null });
    if (!r.ok) throw new Error(r.erro.codigo);
    expect(banco.ler('Vendas/id-1')).not.toBeNull();
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 8, estoquePorDeposito: { d1: 4 } });
    expect(banco.enviosPendentes).toBe(1);
    let confirmada = false;
    void r.valor.noServidor.then(() => (confirmada = true));
    await aguardarAvisos();
    expect(confirmada).toBe(false);
    banco.definirConexao(true);
    await aguardarAvisos();
    expect(confirmada).toBe(true);
  });

  it('produto fora do cache: incremento no depósito; quantidade ausente conta 1; sem itens, só a venda', async () => {
    const { banco, deps } = preparar();
    await registrarVendaV1(deps, {
      ...VENDA,
      itens: [{ produtoId: 'p1' }, { produtoId: 'p1', quantidade: 2 }],
    });
    expect(banco.ler('Produtos/p1')).toMatchObject({ estoque: 7, estoquePorDeposito: { d1: 1 } });
    const r = await registrarVendaV1(deps, { valorTotal: 3 });
    expect(r.ok).toBe(true);
    expect(banco.ler('Vendas/id-2')?.['historicoLogs']).toEqual([
      expect.objectContaining({ detalhes: 'Venda criada no PDV (Total: R$ 3,00)' }),
    ]);
  });

  it('produto que não existe: a venda inteira é recusada no aparelho, sem gravar nada', async () => {
    const { banco, deps } = preparar();
    const r = await registrarVendaV1(deps, { ...VENDA, itens: [{ produtoId: 'sumiu', quantidade: 1 }] });
    expect(r.ok ? null : r.erro.codigo).toBe('documento.inexistente');
    expect(banco.ler('Vendas/id-1')).toBeNull();
  });

  it('os contribuidores entram no mesmo lote e os assinantes recebem o evento depois da gravação', async () => {
    const recebidos: string[] = [];
    const contribuidores = criarRegistroDeContribuidoresDoLote().registrar('resumoDeTeste', {
      contribuir: (evento, escritas) =>
        escritas.incrementar({ colecao: 'loja/Resumos', id: 'dia' }, { vendas: 1 }, { ultima: evento.agregadoId }),
    });
    const assinantes = criarRegistroDeAssinantes()
      .registrar('avisoDeTeste', { tipos: ['VendaRegistrada'], reagir: (e) => recebidos.push(e.agregadoId) })
      .registrar('quebra', {
        tipos: ['VendaRegistrada'],
        reagir: () => {
          throw new Error('falhou');
        },
      });
    const { banco, deps, aoFalharAssinante } = preparar({ contribuidores, assinantes });
    banco.semear('Resumos/dia', { vendas: 2 });
    const r = await registrarVendaV1(deps, VENDA);
    expect(r.ok).toBe(true);
    expect(banco.ler('Resumos/dia')).toEqual({ vendas: 3, ultima: 'id-1' });
    expect(recebidos).toEqual(['id-1']);
    expect(aoFalharAssinante).toHaveBeenCalledOnce();
  });
});
