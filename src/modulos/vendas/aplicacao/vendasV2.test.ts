// Casos de uso v2 de vendas (F6-T02.e; D-43, D-59, D-68, D-69, D-74; M1, M2, A6).
import { describe, expect, it, vi } from 'vitest';

import { diaNoFuso } from '@plataforma/dominio/datas';
import { erroApp, falha, sucesso } from '@plataforma/dominio/erros';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { criarGeradorSequencial, criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarContadorDeUsoV2 } from '@plataforma/infra/contadorDeUso';
import { criarContadoresV2, criarEntidadesV2 } from '@plataforma/infra/repositorioBaseV2';
import { criarBancoEmMemoria, criarUnidadeDeTrabalhoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import { criarCaminhos } from '@plataforma/tenancy/caminhos';
import { RESTO_DA_VENDA_V2 } from '../../../../tests/suporte/vendaV2';
import { criarRegistroDeContribuidoresDoLoteV2 } from './contribuidoresV2';
import { VENDA_CANCELADA, VENDA_EDITADA, VENDA_REGISTRADA } from '../dominio/eventos';
import type { VendaV2 } from '../dominio/vendaV2';
import { vendaDeDocumentoV2, vendaParaDocumentoV2 } from '../infra/mapperV2';
import { cancelarVendaV2, editarVendaV2, registrarVendaV2, type DependenciasDeVendasV2 } from './vendasV2';
import { REGISTROS } from '../../../../tests/suporte/registros';

const COLECOES = criarRegistroDeColecoes([
  declararColecao('empresa', 'Auditoria', { dono: 'plataforma' }),
  declararColecao('empresa', 'Uso', { dono: 'plataforma', documento: 'atual' }),
  declararColecao('empresa', 'Uso', { dono: 'plataforma' }),
  declararColecao('empresa', 'Estoques', { dono: 'estoque' }),
  declararColecao('loja', 'Vendas', { dono: 'vendas' }),
]);

function criarAmbiente() {
  const relogio = criarRelogioManual(new Date('2026-12-15T18:00:00Z'));
  const banco = criarBancoEmMemoria(relogio);
  const caminhos = criarCaminhos({ tipo: 'empresas' }, { empresaId: 'emp1', lojaId: 'loja1' }, COLECOES);
  const ut = criarUnidadeDeTrabalhoEmMemoria(banco, caminhos);
  const gerador = criarGeradorSequencial();
  const entidades = criarEntidadesV2(
    'loja/Vendas',
    {
      leitor: {
        ouvirColecao: () => () => undefined,
        ouvirColecaoComFiltros: () => () => undefined,
        ouvirColecaoNoCache: () => () => undefined,
        ouvirFiltrosComSincronia: () => () => undefined,
        ouvirDocumento: () => () => undefined,
        lerDoCache: async () => null,
        lerDocumento: async () => null,
        lerDoServidor: async () => null,
        lerVersaoVigente: async () => null,
        consultarColecao: async () => [],
        consultarNoServidor: async () => [],
        consultarColecaoPaginada: async () => ({ documentos: [], proximoCursor: null, temMais: false }),
        ouvirPagina: () => () => undefined,
        contarColecao: async () => 0,
        lerColecaoDoCache: async () => [],
      },
      geradorDeId: gerador,
      uid: () => 'u1',
      appVersao: '1.0.0',
      auditoria: 'empresa/Auditoria',
    },
    { entidade: 'Venda', versionada: false, lojaId: 'loja1' },
  );
  const contribuidores = criarRegistroDeContribuidoresDoLoteV2();
  const assinantes = criarRegistroDeAssinantes();
  const falhas: unknown[] = [];
  const deps: DependenciasDeVendasV2 = {
    tipos: REGISTROS.tiposDeProduto,
    politicas: REGISTROS.politicasDeLote,
    status: REGISTROS.statusDaVenda,
    unidadeDeTrabalho: ut,
    relogio,
    uid: () => 'u1',
    diaDe: (em) => diaNoFuso(em, 'America/Sao_Paulo'),
    vendas: {
      novoId: () => gerador.novoId(),
      criar: (e, id, v, a) => entidades.criar(e, vendaParaDocumentoV2(v), a, id),
      ler: async (t, id) => {
        const d = await t.ler(entidades.alvo(id));
        return d ? { versao: Number(d['versao']) || 1, venda: vendaDeDocumentoV2(d), dados: d } : null;
      },
      editar: (e, id, lida, nova, a) => entidades.editar(e, id, lida.dados, vendaParaDocumentoV2(nova), a),
    },
    estoques: criarContadoresV2('empresa/Estoques'),
    contadorDeUso: criarContadorDeUsoV2({
      usoAtual: criarContadoresV2('empresa/Uso/atual'),
      usoDoMes: criarContadoresV2('empresa/Uso'),
      fusoHorario: 'America/Sao_Paulo',
    }),
    contribuidores,
    assinantes,
    aoFalharAssinante: (erro) => falhas.push(erro),
  };
  return { banco, ut, deps, assinantes, contribuidores, falhas };
}

const vendaEntrada = (parcial: Partial<VendaV2> = {}): VendaV2 => ({
  ...RESTO_DA_VENDA_V2,
  status: 'ativa',
  registradaEm: new Date('2026-12-15T18:00:00Z'),
  vendedorUid: 'u1',
  origemId: 'o1',
  edicaoId: null,
  depositoId: 'd1',
  pagamentos: [{ forma: 'pix', valorCentavos: 3000, parcelas: 1, transacao: null }],
  itens: [
    {
      produtoId: 'p1',
      varianteId: 'p1',
      produtoVersao: 1,
      tipoProduto: 'simples',
      nome: 'Item',
      varianteDescricao: '',
      categoriaId: null,
      categoriaNome: null,
      colecaoId: null,
      colecaoNome: null,
      unidade: 'un',
      quantidade: 3,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 1000,
      origemPreco: 'TABELA',
      subtotalCentavos: 3000,
      descontoAlocadoCentavos: 0,
      totalCentavos: 3000,
    },
  ],
  subtotalCentavos: 3000,
  descontoCentavos: 0,
  totalCentavos: 3000,
  taxaCentavos: 0,
  comissaoCentavos: 0,
  liquidoCentavos: 3000,
  itensQtd: 3,
  estoqueAplicado: [],
  ...parcial,
});

describe('vendasV2 (casos de uso)', () => {
  it('recusa registro sem depósito e isola falha de assinante sem desfazer a venda', () => {
    const { deps, assinantes, falhas, banco } = criarAmbiente();
    const semDep = registrarVendaV2(deps, vendaEntrada({ depositoId: '' }));
    expect(semDep.ok ? null : semDep.erro.codigo).toBe('estoque.semDeposito');

    assinantes.registrar('quebra', {
      tipos: [VENDA_REGISTRADA.tipo],
      reagir: () => {
        throw new Error('boom');
      },
    });
    const ok = registrarVendaV2(deps, vendaEntrada());
    expect(ok.ok).toBe(true);
    expect(falhas).toHaveLength(1);
    const id = ok.ok ? ok.valor.id : '';
    expect(banco.ler(`Empresas/emp1/Auditoria/Venda-${id}-1`)?.['dia']).toBe('2026-12-15');
    expect(banco.ler('Empresas/emp1/Uso/2026-12')?.['vendas']).toBe(1);
  });

  it('F13-T05 (AF-27): a venda usa o id do rascunho do carrinho; sem ele, um novo', () => {
    const { deps, banco } = criarAmbiente();
    const doRascunho = registrarVendaV2(deps, vendaEntrada(), undefined, 'venda-do-rascunho');
    expect(doRascunho.ok ? doRascunho.valor.id : null).toBe('venda-do-rascunho');
    expect(banco.ler('Empresas/emp1/Auditoria/Venda-venda-do-rascunho-1')).toMatchObject({
      entidadeId: 'venda-do-rascunho',
    });
    const nova = registrarVendaV2(deps, vendaEntrada(), undefined, '');
    expect(nova.ok ? nova.valor.id : '').not.toBe('');
    expect(nova.ok ? nova.valor.id : null).not.toBe('venda-do-rascunho');
  });

  it('edita com diferença de estoque, detecta conflito e recusa venda ausente ou cancelada', async () => {
    const { deps, banco, assinantes } = criarAmbiente();
    const editou = vi.fn<() => void>();
    const cancelou = vi.fn<() => void>();
    assinantes.registrar('obs', {
      tipos: [VENDA_EDITADA.tipo, VENDA_CANCELADA.tipo],
      reagir: (e) => {
        if (e.tipo === VENDA_EDITADA.tipo) editou();
        else cancelou();
      },
    });
    const reg = registrarVendaV2(deps, vendaEntrada());
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;
    const id = reg.valor.id;

    const naoAchou = await editarVendaV2(deps, 'inexistente', (v) => sucesso(v));
    expect(naoAchou.ok ? null : naoAchou.erro.codigo).toBe('vendas.naoEncontrada');

    const conflito = await editarVendaV2(deps, id, (v) => sucesso(v), { versaoEsperada: 99 });
    expect(conflito.ok ? null : conflito.erro.codigo).toBe('concorrencia.conflito');

    const recusou = await editarVendaV2(deps, id, () => falha(erroApp('validacao.falha')));
    expect(recusou.ok ? null : recusou.erro.codigo).toBe('validacao.falha');

    const ed = await editarVendaV2(
      deps,
      id,
      (v) =>
        sucesso({
          ...v,
          itens: [{ ...v.itens[0]!, quantidade: 5, subtotalCentavos: 5000, totalCentavos: 5000 }],
          itensQtd: 5,
          subtotalCentavos: 5000,
          totalCentavos: 5000,
          liquidoCentavos: 5000,
        }),
      { versaoEsperada: 1 },
    );
    expect(ed.ok).toBe(true);
    expect(editou).toHaveBeenCalledTimes(1);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ p1: -5 });

    const c1 = await cancelarVendaV2(deps, id, 'Cliente desistiu');
    expect(c1.ok).toBe(true);
    expect(cancelou).toHaveBeenCalledTimes(1);
    expect(banco.ler('Empresas/emp1/Estoques/d1')?.['porVariante']).toEqual({ p1: 0 });

    const c2 = await cancelarVendaV2(deps, id);
    expect(c2.ok ? null : c2.erro.codigo).toBe('vendas.jaCancelada');

    const edCancelada = await editarVendaV2(deps, id, (v) => sucesso(v));
    expect(edCancelada.ok ? null : edCancelada.erro.codigo).toBe('vendas.canceladaNaoEdita');
  });

  it('cancelar uma venda num status que esta versão não conhece diz isso, e não "já cancelada" (F15-T05.b)', async () => {
    const { deps, banco } = criarAmbiente();
    const criada = registrarVendaV2(deps, vendaEntrada());
    if (!criada.ok) throw new Error('esperava sucesso');
    const caminho = `Empresas/emp1/Lojas/loja1/Vendas/${criada.valor.id}`;
    banco.semear(caminho, { ...banco.ler(caminho), status: 'devolvida' });
    const r = await cancelarVendaV2(deps, criada.valor.id);
    expect(r.ok ? null : r.erro.codigo).toBe('vendas.statusDesconhecido');
    expect(banco.ler(caminho)?.['status']).toBe('devolvida');
  });

  it('propaga falha quando o lote falha ao enviar', () => {
    const { deps, ut } = criarAmbiente();
    vi.spyOn(ut, 'lote').mockReturnValue({
      operacoes: 0,
      criar: () => undefined,
      atualizarParcial: () => undefined,
      mesclar: () => undefined,
      incrementar: () => undefined,
      enviar: () => falha(erroApp('rede.indisponivel')),
    });
    const r = registrarVendaV2(deps, vendaEntrada());
    expect(r.ok ? null : r.erro.codigo).toBe('rede.indisponivel');
  });
});
