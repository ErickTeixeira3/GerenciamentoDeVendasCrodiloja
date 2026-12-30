import { describe, expect, it, vi } from 'vitest';

import { SEM_CATEGORIA } from '@modulos/catalogo/publico/dominio';
import { erroApp } from '@plataforma/dominio/erros';
import type { Leitor } from '@plataforma/infra/leitura';
import { criarRelogioManual } from '@plataforma/infra/adaptadores';
import { criarFonteEmMemoria } from '@plataforma/infra/fonteDeDados';
import { criarBancoEmMemoria } from '@plataforma/infra/unidadeDeTrabalho/memoria';
import { criarRegistroDeColecoes, declararColecao } from '@plataforma/registros/colecoes';
import type { PaginaDeVendas } from '../aplicacao/consultaHistorico';
import { TODAS_AS_ORIGENS } from '../dominio/filtroDeVendasV1';
import { criarFonteDeHistoricoPaginadoV2, ESPERA_DO_PERIODO_MS, TAMANHO_PAGINA_VENDAS } from './consultaVendasV2';

const COLECOES = criarRegistroDeColecoes([
  declararColecao('empresa', 'ProdutosCustos', { dono: 'catalogo' }),
  declararColecao('loja', 'Vendas', { dono: 'vendas' }),
  declararColecao('loja', 'VendasCustos', { dono: 'vendas' }),
]);

const LOJA = 'Empresas/crodiloja/Lojas/principal';
/** Os custos dos produtos que o catálogo dá (D-104): nenhum produto com custo gravado nestes testes. */
const SEM_CUSTOS_DE_PRODUTOS = () => Promise.resolve(new Map());

const vendaBase = (n: number, cat: string | null) => ({
  status: 'ativa',
  registradaEm: new Date(`2026-12-${String(10 + n).padStart(2, '0')}T12:00:00Z`),
  origemId: 'o1',
  origemNome: 'Alpha',
  depositoId: 'd1',
  depositoNome: 'Loja',
  vendedorUid: 'u1',
  vendedorNome: 'u1@teste.local',
  pagamentos: [{ forma: 'pix', valorCentavos: 1000, parcelas: 1, transacao: null }],
  itens: [
    {
      produtoId: 'p1',
      varianteId: 'p1',
      nome: 'Botton',
      quantidade: 1,
      categoriaId: cat,
      colecaoId: null,
      precoTabelaCentavos: 1000,
      precoUnitarioCentavos: 1000,
      origemPreco: 'TABELA',
      subtotalCentavos: 1000,
      descontoAlocadoCentavos: 0,
      totalCentavos: 1000,
    },
  ],
  categoriaIds: cat ? [cat] : [],
  colecaoIds: [],
  semCategoria: !cat,
  semColecao: true,
  subtotalCentavos: 1000,
  descontoCentavos: 0,
  totalCentavos: 1000,
  taxaCentavos: 0,
  comissaoCentavos: 0,
  liquidoCentavos: 1000,
  itensQtd: 1,
  ajustes: [],
  comissoes: [],
  versao: 1,
});

describe('consultaVendasV2 (F9-T02)', () => {
  it('consulta por edição (E-25, D-60; F14-T06): só as vendas ativas da edição, pelo índice do edicaoId', async () => {
    const banco = criarBancoEmMemoria(criarRelogioManual(new Date('2026-12-17T12:00:00Z')));
    const sessao = criarFonteEmMemoria(banco, COLECOES).abrirSessao({ empresaId: 'crodiloja', lojaId: 'principal' });
    banco.semear(`${LOJA}/Vendas/e1`, { ...vendaBase(1, 'c1'), edicaoId: 'feira-jan' });
    banco.semear(`${LOJA}/Vendas/e2`, { ...vendaBase(2, 'c1'), edicaoId: 'feira-fev' });
    banco.semear(`${LOJA}/Vendas/e3`, { ...vendaBase(3, null), edicaoId: 'feira-jan' });
    banco.semear(`${LOJA}/Vendas/e4`, { ...vendaBase(4, 'c1'), edicaoId: 'feira-jan', status: 'cancelada' });
    const consultar = vi.spyOn(sessao.leitor, 'consultarColecaoPaginada');
    const fonte = criarFonteDeHistoricoPaginadoV2({
      leitor: sessao.leitor,
      custosDosProdutos: SEM_CUSTOS_DE_PRODUTOS,
      veCusto: false,
    });
    const filtro = {
      origemId: TODAS_AS_ORIGENS,
      inicio: '2026-12-01',
      fim: '2026-12-20',
      categorias: [],
      colecoes: [],
    };

    const pagina = await fonte.buscarPagina({ ...filtro, edicaoId: 'feira-jan' }, { limite: 10 });
    expect(pagina.vendas.map((v) => v.id)).toEqual(['e3', 'e1']);
    expect(consultar.mock.calls[0]?.[1].filtros).toContainEqual({ campo: 'edicaoId', op: '==', valor: 'feira-jan' });
    expect(await fonte.contar({ ...filtro, edicaoId: 'feira-jan', categorias: ['c1'] })).toBe(1);
    expect((await fonte.buscarPagina(filtro, { limite: 10 })).vendas.map((v) => v.id)).toEqual(['e3', 'e2', 'e1']);
  });

  it('pagina por cursor em ordem decrescente de registradaEm e omite custos para vendedor', async () => {
    const banco = criarBancoEmMemoria(criarRelogioManual(new Date('2026-12-17T12:00:00Z')));
    const sessao = criarFonteEmMemoria(banco, COLECOES).abrirSessao({
      empresaId: 'crodiloja',
      lojaId: 'principal',
    });

    banco.semear(`${LOJA}/Vendas/v1`, vendaBase(1, 'c1'));
    // F14-T04.c (AF-50): o custo gravado só é lido nas vendas migradas (`legado`); o da v1, que não é, fica de fora.
    banco.semear(`${LOJA}/VendasCustos/v1`, {
      itens: [{ produtoId: 'p1', varianteId: 'p1', custoUnitarioCentavos: 999 }],
      custoCentavos: 999,
    });
    banco.semear(`${LOJA}/Vendas/v2`, vendaBase(2, null));
    banco.semear(`${LOJA}/Vendas/v3`, { ...vendaBase(3, 'c1'), legado: true });
    banco.semear(`${LOJA}/Vendas/v4`, { ...vendaBase(4, 'c1'), status: 'cancelada' });
    banco.semear(`${LOJA}/VendasCustos/v3`, {
      itens: [{ produtoId: 'p1', varianteId: 'p1', custoUnitarioCentavos: 400 }],
      custoCentavos: 400,
    });

    const fonteGerente = criarFonteDeHistoricoPaginadoV2({
      leitor: sessao.leitor,
      custosDosProdutos: SEM_CUSTOS_DE_PRODUTOS,
      veCusto: true,
    });
    const p1 = await fonteGerente.buscarPagina(
      { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-20', categorias: [], colecoes: [] },
      { limite: 2 },
    );
    expect(p1.vendas.map((v) => v.id)).toEqual(['v3', 'v2']);
    // F13-T06: a venda listada traz o custo em centavos (antes, `precoCusto` 4 em reais).
    expect(p1.vendas[0]?.itens[0]?.custoUnitarioCentavos).toBe(400);
    expect(p1.temMais).toBe(true);

    const p2 = await fonteGerente.buscarPagina(
      { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-20', categorias: [], colecoes: [] },
      { limite: 2, cursor: p1.proximoCursor },
    );
    expect(p2.vendas.map((v) => v.id)).toEqual(['v1']);
    expect(p2.vendas[0]?.itens[0]?.custoUnitarioCentavos).toBe(0);
    expect(p2.temMais).toBe(false);

    const fonteVendedor = criarFonteDeHistoricoPaginadoV2({
      leitor: sessao.leitor,
      custosDosProdutos: SEM_CUSTOS_DE_PRODUTOS,
      veCusto: false,
    });
    const semCusto = await fonteVendedor.buscarPagina(
      { origemId: 'o1', inicio: '2026-12-01', fim: '2026-12-20', categorias: [SEM_CATEGORIA], colecoes: [] },
      { limite: 10 },
    );
    expect(semCusto.vendas.map((v) => v.id)).toEqual(['v2']);
    expect(semCusto.vendas[0]?.itens[0]?.custoUnitarioCentavos).toBe(0);
    expect(
      await fonteVendedor.contar({
        origemId: TODAS_AS_ORIGENS,
        inicio: '2026-12-01',
        fim: '2026-12-20',
        categorias: ['c1'],
        colecoes: [],
      }),
    ).toBe(2);

    // F14-T04.d (AF-50): a primeira página ouvida traz a venda nova sem reler a página.
    const todas = { origemId: TODAS_AS_ORIGENS, inicio: '2026-12-01', fim: '2026-12-20', categorias: [], colecoes: [] };
    const paginas: string[][] = [];
    const parar = fonteGerente.ouvirPrimeiraPagina(
      todas,
      (p) => paginas.push(p.vendas.map((v) => v.id)),
      () => undefined,
    );
    await vi.waitFor(() => expect(paginas.at(-1)).toEqual(['v3', 'v2', 'v1']));
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: 'v5' }, vendaBase(5, null));
    lote.enviar();
    await vi.waitFor(() => expect(paginas.at(-1)).toEqual(['v5', 'v3', 'v2', 'v1']));
    parar();

    // F14-T05 (AF-51): o custo gravado que não pôde ser lido faz a consulta falhar com o motivo, e não vira "sem custo"
    // (o lucro sairia pelo custo do produto); a falha não fica guardada, e a próxima consulta lê de novo.
    const semRede = erroApp('rede.indisponivel');
    let falhar = true;
    const fonteSemRede = criarFonteDeHistoricoPaginadoV2({
      leitor: {
        ...sessao.leitor,
        lerDocumento: async (alvo) => (falhar ? Promise.reject(semRede) : sessao.leitor.lerDocumento(alvo)),
      },
      custosDosProdutos: SEM_CUSTOS_DE_PRODUTOS,
      veCusto: true,
    });
    await expect(fonteSemRede.buscarPagina(todas, { limite: 10 })).rejects.toBe(semRede);
    await expect(fonteSemRede.listarParaCalculo(todas, { veCusto: true })).rejects.toBe(semRede);
    falhar = false;
    const comRede = await fonteSemRede.buscarPagina(todas, { limite: 10 });
    expect(comRede.vendas.find((v) => v.id === 'v3')?.itens[0]?.custoUnitarioCentavos).toBe(400);
  });
});

describe('filtros combinados: o período ouvido (F15-T05.c, AF-63)', () => {
  const FILTRO = {
    origemId: 'o1',
    inicio: '2026-12-01',
    fim: '2026-12-31',
    categorias: ['c1'],
    colecoes: [],
  };

  /** 30 vendas migradas da categoria c1 e 5 sem categoria, com as consultas e as leituras de custo espiadas. */
  function montar(opcoes: { readonly mudarLeitor?: (leitor: Leitor) => Leitor } = {}) {
    const banco = criarBancoEmMemoria(criarRelogioManual(new Date('2026-12-17T12:00:00Z')));
    const sessao = criarFonteEmMemoria(banco, COLECOES).abrirSessao({ empresaId: 'crodiloja', lojaId: 'principal' });
    for (let n = 0; n < 35; n += 1) {
      const id = `v${String(n).padStart(2, '0')}`;
      const registradaEm = new Date(Date.UTC(2026, 11, 2, 12, n));
      banco.semear(`${LOJA}/Vendas/${id}`, { ...vendaBase(1, n < 30 ? 'c1' : null), registradaEm, legado: true });
      banco.semear(`${LOJA}/VendasCustos/${id}`, { itens: [], custoCentavos: 0 });
    }
    const leitor = opcoes.mudarLeitor?.(sessao.leitor) ?? sessao.leitor;
    const espias = {
      ouvir: vi.spyOn(leitor, 'ouvirFiltrosComSincronia'),
      consultar: vi.spyOn(leitor, 'consultarColecao'),
      paginar: vi.spyOn(leitor, 'consultarColecaoPaginada'),
      custos: vi.spyOn(leitor, 'lerDocumento'),
    };
    const fonte = criarFonteDeHistoricoPaginadoV2({ leitor, custosDosProdutos: SEM_CUSTOS_DE_PRODUTOS, veCusto: true });
    return { sessao, fonte, espias };
  }

  it('a lista, os indicadores e o lucro saem das vendas ouvidas uma vez; o custo, só do que aparece ou soma', async () => {
    const { sessao, fonte, espias } = montar();
    const paginas: PaginaDeVendas[] = [];
    const falhou = vi.fn<(erro: unknown) => void>();
    const parar = fonte.ouvirPrimeiraPagina(FILTRO, (p) => paginas.push(p), falhou);
    await vi.waitFor(() => expect(paginas).toHaveLength(1));
    const [pagina] = paginas;
    expect(pagina?.vendas.map((v) => v.id)).toEqual(
      Array.from({ length: TAMANHO_PAGINA_VENDAS }, (_, i) => `v${String(29 - i).padStart(2, '0')}`),
    );
    expect(pagina).toMatchObject({ temMais: true, doPeriodoOuvido: true });
    // A ordem é a do índice de `Vendas` (origem, situação e data, da mais nova para a mais antiga).
    expect(espias.ouvir.mock.calls[0]?.[4]).toEqual({ campo: 'registradaEm', direcao: 'desc' });
    expect(espias.custos).toHaveBeenCalledTimes(TAMANHO_PAGINA_VENDAS);

    // A página seguinte já está no aparelho: só o custo das 5 vendas dela é lido.
    const seguinte = await fonte.buscarPagina(FILTRO, { cursor: pagina?.proximoCursor });
    expect(seguinte.vendas.map((v) => v.id)).toEqual(['v04', 'v03', 'v02', 'v01', 'v00']);
    expect([seguinte.temMais, seguinte.proximoCursor]).toEqual([false, null]);
    expect(espias.custos).toHaveBeenCalledTimes(30);
    expect(await fonte.listarParaCalculo(FILTRO, { veCusto: false, doAparelho: true })).toHaveLength(30);
    expect(await fonte.listarParaCalculo(FILTRO, { veCusto: true })).toHaveLength(30);
    expect(await fonte.contar(FILTRO)).toBe(30);

    // Uma venda noutro aparelho: chega pelo listener, e nada é consultado de novo.
    const lote = sessao.unidadeDeTrabalho.lote();
    lote.criar({ colecao: 'loja/Vendas', id: 'nova' }, { ...vendaBase(5, 'c1'), legado: true });
    lote.enviar();
    await vi.waitFor(() => expect(paginas.at(-1)?.vendas[0]?.id).toBe('nova'));
    expect(await fonte.listarParaCalculo(FILTRO, { veCusto: false, doAparelho: true })).toHaveLength(31);
    expect(espias.consultar).not.toHaveBeenCalled();
    expect(espias.paginar).not.toHaveBeenCalled();
    expect(falhou).not.toHaveBeenCalled();

    // Sem a tela aberta, a consulta volta a ser feita; a página avulsa filtra no aparelho e guarda o que sobrou.
    parar();
    expect(await fonte.listarParaCalculo(FILTRO, { veCusto: false })).toHaveLength(31);
    expect(espias.consultar).toHaveBeenCalledTimes(1);
    const avulsa = await fonte.buscarPagina(FILTRO, { limite: 30 });
    expect([avulsa.vendas.length, avulsa.temMais]).toEqual([30, true]);
    const resto = await fonte.buscarPagina(FILTRO, { limite: 30, cursor: avulsa.proximoCursor });
    expect(resto.vendas.map((v) => v.id)).toEqual(['v00']);
  });

  it('sem rede: a lista e os indicadores mostram o que o aparelho tem; o vazio e o lucro falham com o motivo', async () => {
    const semRede = erroApp('rede.indisponivel');
    let entregar: Parameters<Leitor['ouvirFiltrosComSincronia']>[2] = () => undefined;
    const { sessao, fonte } = montar({
      mudarLeitor: (leitor) => ({
        ...leitor,
        ouvirFiltrosComSincronia: (_chave, _filtros, aoMudar) => {
          entregar = aoMudar;
          return () => undefined;
        },
        consultarColecao: () => Promise.reject(semRede),
      }),
    });
    const guardadas = await sessao.leitor.consultarColecao('loja/Vendas', []);
    vi.useFakeTimers();
    try {
      const aoMudar = vi.fn<(pagina: PaginaDeVendas) => void>();
      const aoFalhar = vi.fn<(erro: unknown) => void>();
      fonte.ouvirPrimeiraPagina(FILTRO, aoMudar, aoFalhar);
      const deTela = { veCusto: false, doAparelho: true };
      entregar([], false);
      expect(aoFalhar).toHaveBeenCalledWith(semRede);
      await expect(fonte.listarParaCalculo(FILTRO, deTela)).rejects.toEqual(semRede);

      entregar(guardadas.slice(0, 3), false);
      await vi.advanceTimersByTimeAsync(0);
      expect(aoMudar.mock.calls.at(-1)?.[0].vendas.map((v) => v.id)).toEqual(['v00', 'v01', 'v02']);
      expect(await fonte.listarParaCalculo(FILTRO, deTela)).toHaveLength(3);
      const lucro = fonte.listarParaCalculo(FILTRO, { veCusto: true }).catch((erro: unknown) => erro);
      await vi.advanceTimersByTimeAsync(ESPERA_DO_PERIODO_MS);
      expect(await lucro).toEqual(semRede);

      // O período sem venda que o servidor confirma é uma lista vazia, sem falha.
      entregar([], true);
      await vi.advanceTimersByTimeAsync(0);
      expect(aoMudar.mock.calls.at(-1)?.[0].vendas).toEqual([]);
      expect(aoFalhar).toHaveBeenCalledTimes(1);
      expect(await fonte.listarParaCalculo(FILTRO, { veCusto: true })).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });
});
