// Vendas v2 integradas em memória (F6-T02.e; D-13, D-29, D-43, D-59, D-68, D-75, D-84; DoD-02, DoD-28):
// liga catálogo, estoque, origens, precificação, promoções, pagamentos, vendas e relatórios sobre `criarContextoV2EmMemoria`
// e valida 100% dos documentos gravados contra os esquemas v2.
import { describe, expect, it } from 'vitest';
import { dadosDaPromocao, dadosDaRegra, pct, promocaoDeTeste, reais, regraDeTeste } from '../suporte/entidades';
import { edicaoDeTeste, vendaDoPdvDeTeste } from '../suporte/vendaDoPdv';
import { centavos } from '@plataforma/dominio/dinheiro';

import { criarRepositoriosDoCatalogoV2 } from '@modulos/catalogo/publico/infra';
import { ESQUEMAS_DO_CATALOGO } from '@modulos/catalogo/modulo.esquemas';
import {
  CATEGORIAS,
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
  COLECOES,
  CUSTOS_DOS_PRODUTOS,
  PRODUTOS,
} from '@modulos/catalogo/colecoes';
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_MOVIMENTOS,
  DEPOSITOS,
  DOCUMENTO_DO_ESTOQUE,
} from '@modulos/estoque/colecoes';
import { criarRepositoriosDoEstoqueV2 } from '@modulos/estoque/publico/infra';
import { ESQUEMAS_DO_ESTOQUE } from '@modulos/estoque/modulo.esquemas';
import { COLECAO_DE_ORIGENS } from '@modulos/origens/colecoes';
import { criarRepositoriosDeOrigensV2 } from '@modulos/origens/publico/infra';
import { ESQUEMAS_DAS_ORIGENS } from '@modulos/origens/modulo.esquemas';
import { DOCUMENTO_DAS_FORMAS, FORMAS_DE_PAGAMENTO } from '@modulos/pagamentos/colecoes';
import { criarRepositoriosDePagamentosV2 } from '@modulos/pagamentos/publico/infra';
import { ESQUEMAS_DE_PAGAMENTOS } from '@modulos/pagamentos/modulo.esquemas';
import { COLECAO_DE_REGRAS, REGRAS_DE_PRECO } from '@modulos/precificacao/colecoes';
import { criarRepositoriosDaPrecificacaoV2 } from '@modulos/precificacao/publico/infra';
import { ESQUEMAS_DA_PRECIFICACAO } from '@modulos/precificacao/modulo.esquemas';
import { COLECAO_DE_PROMOCOES, PROMOCOES } from '@modulos/promocoes/colecoes';
import { criarRepositoriosDePromocoesV2 } from '@modulos/promocoes/publico/infra';
import { ESQUEMAS_DAS_PROMOCOES } from '@modulos/promocoes/modulo.esquemas';
import { COLECAO_DE_RESUMOS, RESUMOS } from '@modulos/relatorios/colecoes';
import { criarContribuidorDoResumo } from '@modulos/relatorios/publico/aplicacao';
import { ESQUEMAS_DE_RELATORIOS } from '@modulos/relatorios/modulo.esquemas';
import { COLECAO_DE_CUSTOS_DAS_VENDAS, COLECAO_DE_VENDAS, CUSTOS_DAS_VENDAS } from '@modulos/vendas/colecoes';
import {
  criarRegistroDeContribuidoresDoLoteV2,
  type FiltroDeConsultaDeVendas,
} from '@modulos/vendas/publico/aplicacao';
import { TODAS_AS_ORIGENS } from '@modulos/vendas/publico/dominio';
import { criarRepositoriosDeVendasV2 } from '@modulos/vendas/publico/infra';
import { ESQUEMAS_DE_VENDAS } from '@modulos/vendas/modulo.esquemas';
import { criarRegistroDeAssinantes } from '@plataforma/eventos/registros';
import { criarContadoresV2 } from '@plataforma/infra/repositorioBaseV2';
import { ESQUEMAS_DA_PLATAFORMA } from '@plataforma/modulo.esquemas';
import { DA_EMPRESA, DA_LOJA, criarContextoV2EmMemoria, errosDosEsquemas } from '../suporte/contextoV2';
import { REGISTROS } from '../suporte/registros';

function criarSessaoV2(veCusto = true) {
  const { banco, ctx, relogio } = criarContextoV2EmMemoria(
    [
      COLECAO_DE_CATEGORIAS,
      COLECAO_DE_COLECOES,
      COLECAO_DE_PRODUTOS,
      COLECAO_DE_CUSTOS,
      COLECAO_DE_FOTOS,
      COLECAO_DE_DEPOSITOS,
      COLECAO_DE_ESTOQUES,
      COLECAO_DE_MOVIMENTOS,
      DOCUMENTO_DO_ESTOQUE,
      COLECAO_DE_ORIGENS,
      COLECAO_DE_REGRAS,
      COLECAO_DE_PROMOCOES,
      DOCUMENTO_DAS_FORMAS,
      COLECAO_DE_VENDAS,
      COLECAO_DE_CUSTOS_DAS_VENDAS,
      COLECAO_DE_RESUMOS,
    ],
    { plano: { lojas: null, produtos: null, depositos: null, membros: null, fotos: null, vendasMes: 1 } },
  );
  const estoque = criarRepositoriosDoEstoqueV2(ctx);
  const catalogo = criarRepositoriosDoCatalogoV2(ctx, { estoque: estoque.paraOCatalogo, veCusto });
  const origens = criarRepositoriosDeOrigensV2(ctx);
  const precificacao = criarRepositoriosDaPrecificacaoV2(ctx);
  const promocoes = criarRepositoriosDePromocoesV2(ctx);
  const pagamentos = criarRepositoriosDePagamentosV2(ctx, REGISTROS.formasDePagamento);
  const contribuidores = criarRegistroDeContribuidoresDoLoteV2();
  contribuidores.registrar(
    'resumos.diario',
    criarContribuidorDoResumo({ resumos: criarContadoresV2(RESUMOS), fusoHorario: 'America/Sao_Paulo' }),
  );
  const assinantes = criarRegistroDeAssinantes();
  const vendas = criarRepositoriosDeVendasV2(ctx, {
    tipos: REGISTROS.tiposDeProduto,
    politicas: REGISTROS.politicasDeLote,
    status: REGISTROS.statusDaVenda,
    estoque: estoque.paraAVenda,
    colecoes: {
      categorias: CATEGORIAS,
      colecoes: COLECOES,
      produtos: PRODUTOS,
      custosDosProdutos: CUSTOS_DOS_PRODUTOS,
      depositos: DEPOSITOS,
      regras: REGRAS_DE_PRECO,
      promocoes: PROMOCOES,
      formas: FORMAS_DE_PAGAMENTO,
    },
    autorNome: () => 'Maria',
    fusoHorario: 'America/Sao_Paulo',
    veCusto,
    contribuidores,
    assinantes,
    aoFalharAssinante: (erro) => {
      throw erro;
    },
  });
  return { banco, ctx, relogio, estoque, catalogo, origens, precificacao, promocoes, pagamentos, vendas };
}

/** Todas as vendas ativas, sem filtro (F13-T06: a consulta do histórico, no lugar da escuta da lista inteira). */
const TODAS: FiltroDeConsultaDeVendas = {
  origemId: TODAS_AS_ORIGENS,
  inicio: '',
  fim: '',
  categorias: [],
  colecoes: [],
};

describe('vendas v2 (repositório e integração em memória)', () => {
  it('registra, edita e cancela com resumo, uso, estoque, contextoPreco e esquemas válidos', async () => {
    const s = criarSessaoV2(true);
    const dep = await s.estoque.depositos.criar({ nome: 'Loja', padrao: true });
    const cat = await s.catalogo.categorias.criar('Camisetas');
    const orig = await s.origens.origens.criar('Feira', null);
    expect(dep.ok && cat.ok && orig.ok).toBe(true);
    if (!dep.ok || !cat.ok || !orig.ok) return;

    const prod = await s.catalogo.produtos.criar({
      nome: 'Camiseta P',
      precoCentavos: centavos(5000),
      custoCentavos: centavos(2000),
      estoqueInicial: 10,
      categoriaId: cat.valor.id,
      colecaoId: '',
    });
    expect(prod.ok).toBe(true);
    if (!prod.ok) return;

    // F13-T04: as entidades que as telas gravam; "todas as origens" é `null` (sem o sentinela `['todas']`).
    await s.precificacao.regras.criar(dadosDaRegra(orig.valor.id, { nome: 'Regra Feira', comissao: pct(10) }));
    await s.promocoes.promocoes.criar(
      dadosDaPromocao({ nome: 'Leve 2', tipoAlvo: 'geral', alvoIds: [], quantidadeMinima: 2, desconto: reais(10) }),
    );
    await s.pagamentos.formas.salvar({
      pix: { taxa: { ativo: false, ajuste: pct(0) }, desconto: { ativo: false, ajuste: pct(0) } },
    });

    // Vende 2 unidades (mesmo com vendasMes = 1 no plano, a venda passa e conta 2, D-59/Q-30). F13-T06 (AF-25): a venda
    // vai como o PDV a manda (`vendaDoPdvV2`): R$ 100,00, menos R$ 10,00 da "Leve 2", e 10% de comissão da regra.
    const camiseta = (quantidade: number) => ({
      produtoId: prod.valor.id,
      nome: 'Camiseta P',
      quantidade,
      precoCentavos: 5000,
      categoriaId: cat.valor.id,
    });
    const reg1 = await s.vendas.casosDeUso.registrar(
      vendaDoPdvDeTeste({
        origem: { id: orig.valor.id, nome: 'Feira' },
        regra: regraDeTeste(orig.valor.id, { nome: 'Regra Feira', comissao: pct(10) }),
        promocoes: [
          promocaoDeTeste('pr1', {
            nome: 'Leve 2',
            tipoAlvo: 'geral',
            alvoIds: [],
            quantidadeMinima: 2,
            desconto: reais(10),
          }),
        ],
        formaId: 'pix',
        observacoes: 'Obs 1',
        linhas: [camiseta(2)],
      }),
    );
    expect(reg1.ok).toBe(true);
    if (!reg1.ok) return;
    expect(s.banco.ler(`${DA_LOJA}/Vendas/${reg1.valor.id}`)).toMatchObject({
      subtotalCentavos: 10000,
      descontoCentavos: 1000,
      totalCentavos: 9000,
      comissaoCentavos: 900,
    });

    const reg2 = await s.vendas.casosDeUso.registrar(
      vendaDoPdvDeTeste({ origem: { id: orig.valor.id, nome: 'Feira' }, formaId: 'pix', linhas: [camiseta(1)] }),
    );
    expect(reg2.ok).toBe(true);
    expect(s.banco.ler(`${DA_EMPRESA}/Uso/2026-12`)?.['vendas']).toBe(2);
    expect(s.banco.ler(`${DA_EMPRESA}/Estoques/${dep.valor.id}`)?.['porVariante']).toEqual({ [prod.valor.id]: 7 });

    const vendaDoc = s.banco.ler(`${DA_LOJA}/Vendas/${reg1.valor.id}`);
    expect(vendaDoc?.['contextoPreco']).toMatchObject({
      regra: { id: orig.valor.id, versao: 1 },
      pagamentos: { versao: 1 },
    });
    expect((vendaDoc?.['contextoPreco'] as { promocoes: unknown[] } | undefined)?.promocoes).toHaveLength(1);

    // Edita a 1ª venda (passa de 2 para 4 unidades, com R$ 10,00 de desconto manual, e muda a observação, sem mudar o
    // depósito). F13-T06: a edição v2 calculada sem contexto histórico mantém a comissão gravada (antes: sem enviá-la).
    const edit = await s.vendas.casosDeUso.editar(
      reg1.valor.id,
      edicaoDeTeste({
        origem: { id: orig.valor.id, nome: 'Feira' },
        formaPagamento: 'pix',
        descontoManual: reais(10),
        comissaoOriginalCentavos: 900,
        observacoes: 'Editada',
        linhas: [camiseta(4)],
      }),
    );
    expect(edit.ok).toBe(true);
    expect(s.banco.ler(`${DA_EMPRESA}/Estoques/${dep.valor.id}`)?.['porVariante']).toEqual({ [prod.valor.id]: 5 });
    expect(s.banco.ler(`${DA_LOJA}/Vendas/${reg1.valor.id}`)?.['comissaoCentavos']).toBe(900);

    // Lista as vendas como o histórico (com custo). F13-T06: a consulta do histórico, em centavos.
    const { vendas: lista } = await s.vendas.consultaPaginada.buscarPagina(TODAS);
    const vEditada = lista.find((x) => x.id === reg1.valor.id);
    expect(vEditada?.comissaoCentavos).toBe(900);
    expect(vEditada?.itens[0]?.custoUnitarioCentavos).toBe(2000);

    // Cancela a 1ª venda
    const cancel = await s.vendas.casosDeUso.cancelar(reg1.valor.id, 'Teste');
    expect(cancel.ok).toBe(true);
    expect(s.banco.ler(`${DA_EMPRESA}/Estoques/${dep.valor.id}`)?.['porVariante']).toEqual({ [prod.valor.id]: 9 });
    expect(s.banco.ler(`${DA_LOJA}/Resumos/2026-12-15`)).toMatchObject({
      vendas: 1,
      canceladas: 1,
      totalCentavos: 5000,
    });

    // Todos os documentos gravados passam nos esquemas v2 (excluindo subcoleções /Versoes/ já validadas nos próprios módulos)
    expect(
      errosDosEsquemas(s.banco, [
        [/\/Versoes\/\d+$/, null, ''],
        [`${DA_EMPRESA}/Auditoria/`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Auditoria'],
        [`${DA_EMPRESA}/Uso/atual`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Uso/atual'],
        [`${DA_EMPRESA}/Uso/`, ESQUEMAS_DA_PLATAFORMA, 'empresa/Uso'],
        [`${DA_EMPRESA}/Categorias/`, ESQUEMAS_DO_CATALOGO, 'empresa/Categorias'],
        [`${DA_EMPRESA}/Produtos/`, ESQUEMAS_DO_CATALOGO, 'empresa/Produtos'],
        [`${DA_EMPRESA}/ProdutosCustos/`, ESQUEMAS_DO_CATALOGO, 'empresa/ProdutosCustos'],
        [`${DA_EMPRESA}/Depositos/`, ESQUEMAS_DO_ESTOQUE, 'empresa/Depositos'],
        [`${DA_EMPRESA}/Estoques/`, ESQUEMAS_DO_ESTOQUE, 'empresa/Estoques'],
        [`${DA_EMPRESA}/MovimentosEstoque/`, ESQUEMAS_DO_ESTOQUE, 'empresa/MovimentosEstoque'],
        [`${DA_LOJA}/Origens/`, ESQUEMAS_DAS_ORIGENS, 'loja/Origens'],
        [`${DA_LOJA}/RegrasPreco/`, ESQUEMAS_DA_PRECIFICACAO, 'loja/RegrasPreco'],
        [`${DA_EMPRESA}/Promocoes/`, ESQUEMAS_DAS_PROMOCOES, 'empresa/Promocoes'],
        [`${DA_LOJA}/Configuracoes/formasPagamento`, ESQUEMAS_DE_PAGAMENTOS, 'loja/Configuracoes/formasPagamento'],
        [`${DA_LOJA}/Vendas/`, ESQUEMAS_DE_VENDAS, 'loja/Vendas'],
        [`${DA_LOJA}/VendasCustos/`, ESQUEMAS_DE_VENDAS, 'loja/VendasCustos'],
        [`${DA_LOJA}/Resumos/`, ESQUEMAS_DE_RELATORIOS, 'loja/Resumos'],
      ]),
    ).toEqual([]);
  });

  it('F13-T05 (AF-27; PDVVEN-36): reenviar com o id do rascunho não grava outra venda nem baixa o estoque de novo', async () => {
    const s = criarSessaoV2(true);
    const dep = await s.estoque.depositos.criar({ nome: 'Loja', padrao: true });
    const orig = await s.origens.origens.criar('Feira', null);
    const prod = await s.catalogo.produtos.criar({ nome: 'Boné', precoCentavos: centavos(3000), estoqueInicial: 5 });
    if (!dep.ok || !orig.ok || !prod.ok) throw new Error('preparo');
    const venda = vendaDoPdvDeTeste({
      origem: { id: orig.valor.id },
      formaId: 'pix',
      linhas: [{ produtoId: prod.valor.id, nome: 'Boné', quantidade: 1, precoCentavos: 3000 }],
    });
    const primeira = await s.vendas.casosDeUso.registrar(venda, 'venda-do-rascunho');
    const reenvio = await s.vendas.casosDeUso.registrar(venda, 'venda-do-rascunho');
    expect(primeira.ok && [primeira.valor.id, primeira.valor.jaRegistrada]).toEqual(['venda-do-rascunho', undefined]);
    expect(reenvio.ok && [reenvio.valor.id, reenvio.valor.jaRegistrada]).toEqual(['venda-do-rascunho', true]);
    expect(s.banco.ler(`${DA_EMPRESA}/Uso/2026-12`)?.['vendas']).toBe(1);
    expect(s.banco.ler(`${DA_EMPRESA}/Estoques/${dep.valor.id}`)?.['porVariante']).toEqual({ [prod.valor.id]: 4 });
    expect(s.banco.ler(`${DA_LOJA}/Vendas/venda-do-rascunho`)).toMatchObject({ totalCentavos: 3000 });
  });

  it('veCusto: false não lê os custos e entrega o custo 0 (D-29)', async () => {
    const s = criarSessaoV2(false);
    const dep = await s.estoque.depositos.criar({ nome: 'Loja', padrao: true });
    const orig = await s.origens.origens.criar('Feira', null);
    expect(dep.ok && orig.ok).toBe(true);
    if (!dep.ok || !orig.ok) return;
    await s.catalogo.produtos.criar({
      nome: 'Boné',
      precoCentavos: centavos(3000),
      custoCentavos: centavos(1500),
      estoqueInicial: 5,
    });
    const reg = await s.vendas.casosDeUso.registrar(
      vendaDoPdvDeTeste({
        origem: { id: orig.valor.id, nome: 'Feira' },
        formaId: 'pix',
        linhas: [{ produtoId: 'id-2', nome: 'Boné', quantidade: 1, precoCentavos: 3000 }],
      }),
    );
    expect(reg.ok).toBe(true);

    // Semeia um VendasCustos manualmente para provar que veCusto=false não o lê
    if (reg.ok) {
      s.banco.semear(`${DA_LOJA}/${CUSTOS_DAS_VENDAS.split('/').pop()}/${reg.valor.id}`, {
        uid: 'migracao',
        em: s.relogio.agora(),
        schemaVersao: 2,
        itens: [{ produtoId: 'id-2', varianteId: 'id-2', custoUnitarioCentavos: 1500 }],
        custoCentavos: 1500,
      });
    }
    const { vendas: lista } = await s.vendas.consultaPaginada.buscarPagina(TODAS);
    expect(lista[0]?.itens[0]?.custoUnitarioCentavos).toBe(0);
  });
});
