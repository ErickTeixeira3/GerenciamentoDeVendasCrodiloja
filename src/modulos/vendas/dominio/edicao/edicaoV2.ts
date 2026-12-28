// Domínio da edição de venda v2 (F7-T04; §5.7, A9, M19, S-03, S-04, D-13/14/15/30/36/46/75, E-06):
// - Vendas v2 com `contextoPreco` recalculam promoções, regra da origem e forma de pagamento usando as versões da época
//   (`registradaEm`), preservando preços dos itens já gravados salvo edição manual (`MANUAL`) ou clique explícito em
//   "Reaplicar preços da nova origem" (`S-03`).
// - Troca de forma de pagamento recalcula taxa e desconto pela configuração histórica (`A9`).
// - Troca de origem recalcula comissão e desconto padrão pela regra da nova origem na versão da época (`D-15`).
// - Vendas legadas (`legado: true`) ou pré-versionamento (`semContextoHistorico`) mantêm descontos gravados (`S-04`).
import { ajusteLigado } from '@modulos/pagamentos/publico/dominio';
import type { OrigemPreco } from '@modulos/precificacao/publico/dominio';
import { alocarPeloMaiorResto, centavos, naoNegativo, subtrair, ZERO } from '@plataforma/dominio/dinheiro';
import type { CampoDeDesconto } from '../checkout/campoDeDesconto';
import { subtotalDoItem, type ItemDoCarrinho } from '../checkout/carrinho';
import { calcularDescontoAutomaticoV1, type ContextoDoCheckout } from '../checkout/checkoutV1';
import { calcularCheckoutV2, type ComissaoCalculadaV2 } from '../checkout/checkoutV2';
import { chaveDoAjusteV2 } from '../checkout/etapas';
import type { ItemDaVendaListada } from '../historicoV2';
import { motorDaVenda, type RegistrosDaVenda } from '../registrosDeVendas';
import type { AjusteDaVendaV2, ComissaoDaVendaV2, ItemDaVendaV2 } from '../vendaV2';
import {
  calcularModoLegado,
  comissaoParaCalculo,
  custoELucro,
  normalizarOrigemPrecoV2,
  paraAjustesDaTela,
  type EntradaDaEdicaoV2,
  type ItemEditavelV2,
  type ResultadoDaEdicaoV2,
} from './edicaoV2Legado';

export * from './edicaoV2Legado';

const ORIGENS_DO_PRECO: ReadonlySet<string> = new Set<OrigemPreco>([
  'TABELA',
  'REGRA_PRODUTO',
  'REGRA_COLECAO',
  'REGRA_CATEGORIA',
  'MANUAL',
]);

/**
 * O item da venda listada no histórico, pronto para a edição (F13-T06; antes, `itemEditavelDeGravado` sobre o objeto
 * da tela de hoje): sem nome, "Produto"; sem versão, 1; quantidade de pelo menos 1; e uma origem de preço que a
 * cadeia não conhece vira `TABELA`, como fazia a ida e volta pelo formato da tela.
 */
export function itemEditavelDaVenda(item: ItemDaVendaListada): ItemEditavelV2 {
  return {
    produtoId: item.produtoId,
    varianteId: item.varianteId || item.produtoId,
    produtoVersao: item.produtoVersao || 1,
    tipoProduto: item.tipoProduto || 'simples',
    nome: item.nome || 'Produto',
    varianteDescricao: item.varianteDescricao,
    categoriaId: item.categoriaId || null,
    categoriaNome: item.categoriaNome || null,
    colecaoId: item.colecaoId || null,
    colecaoNome: item.colecaoNome || null,
    unidade: item.unidade || 'un',
    quantidade: Math.max(1, item.quantidade || 1),
    precoTabelaCentavos: centavos(Math.round(item.precoTabelaCentavos)),
    precoUnitarioCentavos: centavos(Math.round(item.precoUnitarioCentavos)),
    origemPreco: ORIGENS_DO_PRECO.has(item.origemPreco) ? item.origemPreco : 'TABELA',
    custoUnitarioCentavos: centavos(Math.round(item.custoUnitarioCentavos)),
  };
}

function toItensCarrinho(itens: readonly ItemEditavelV2[], regraId: string | null): ItemDoCarrinho[] {
  return itens.map((item) => ({
    produtoId: item.produtoId,
    nome: item.nome,
    quantidade: item.quantidade,
    preco: {
      precoUnitarioCentavos: item.precoUnitarioCentavos,
      precoTabelaCentavos: item.precoTabelaCentavos,
      origemPreco: normalizarOrigemPrecoV2(item.origemPreco) as ItemDoCarrinho['preco']['origemPreco'],
      regraId,
      regraNome: null,
    },
    precoCustoCentavos: item.custoUnitarioCentavos,
    categoriaId: item.categoriaId,
    colecaoId: item.colecaoId,
  }));
}

function resultadoV2ParaEdicao(
  itensOriginais: readonly ItemEditavelV2[],
  r: ReturnType<typeof calcularCheckoutV2>,
): ResultadoDaEdicaoV2 {
  const ajustes = r.ajustes.filter((a) => !a.desligado).map(({ desligado: _d, ...rest }) => rest);
  const itens: ItemDaVendaV2[] = itensOriginais.map((orig, idx) => {
    const calc = r.itens[idx]!;
    return {
      produtoId: orig.produtoId,
      varianteId: orig.varianteId,
      produtoVersao: orig.produtoVersao,
      tipoProduto: orig.tipoProduto,
      nome: orig.nome,
      varianteDescricao: orig.varianteDescricao,
      categoriaId: orig.categoriaId,
      categoriaNome: orig.categoriaNome,
      colecaoId: orig.colecaoId,
      colecaoNome: orig.colecaoNome,
      unidade: orig.unidade,
      quantidade: orig.quantidade,
      precoTabelaCentavos: orig.precoTabelaCentavos,
      precoUnitarioCentavos: orig.precoUnitarioCentavos,
      origemPreco: orig.origemPreco,
      subtotalCentavos: calc.subtotalCentavos,
      descontoAlocadoCentavos: calc.descontoAlocadoCentavos,
      totalCentavos: calc.totalCentavos,
    };
  });
  const comissoes: ComissaoDaVendaV2[] = r.comissoes.map((c: ComissaoCalculadaV2) => ({ ...c }));
  return {
    itens,
    ajustes,
    ajustesDaTela: r.ajustes,
    comissoes,
    subtotalCentavos: r.subtotalCentavos,
    descontoCentavos: r.descontoCentavos,
    totalCentavos: r.totalCentavos,
    taxaCentavos: r.taxaCentavos,
    comissaoCentavos: r.comissaoCentavos,
    liquidoCentavos: r.liquidoCentavos,
    ...custoELucro(itensOriginais, r.totalCentavos, r.taxaCentavos, r.comissaoCentavos),
  };
}

/** Os registros que a edição usa, montados na raiz de composição (F14-T02.b). */
export type RegistrosDaEdicao = Pick<
  RegistrosDaVenda,
  'motoresDeCheckout' | 'estrategiasDePromocao' | 'formasDePagamento'
>;

/**
 * Recalcula a venda editada pelo modo legado (`S-04`/`D-75`) ou pelo motor da venda (`checkout@1` / `checkout@2`), cada
 * um com a sua composição congelada (D-73).
 */
export function calcularEdicaoV2(entrada: EntradaDaEdicaoV2, registros: RegistrosDaEdicao): ResultadoDaEdicaoV2 {
  if (entrada.legado || entrada.semContextoHistorico) return calcularModoLegado(entrada);

  const motor = motorDaVenda(entrada.versaoMotor, registros.motoresDeCheckout);
  const itensCarrinho = toItensCarrinho(entrada.itens, entrada.contexto.regra?.id ?? null);
  const contexto: ContextoDoCheckout = {
    origemId: entrada.origemId,
    regra: entrada.contexto.regra,
    promocoes: entrada.contexto.promocoes,
    pagamentos: entrada.contexto.pagamentos,
    formaId: entrada.formaId,
  };

  if (motor.versao === 'checkout@2') {
    const r = motor.calcular(itensCarrinho, {
      contexto,
      descontoManual: entrada.descontoManual,
      descontosDesligados: entrada.descontosDesligados,
      estrategiasDePromocao: registros.estrategiasDePromocao,
      formas: registros.formasDePagamento,
    });
    return resultadoV2ParaEdicao(entrada.itens, r);
  }

  const auto = calcularDescontoAutomaticoV1(itensCarrinho, contexto);
  const campo: CampoDeDesconto = entrada.descontoManual
    ? { entrada: entrada.descontoManual, editado: true, automaticoAnterior: auto.automaticoCentavos, modo: 'MANUAL' }
    : {
        entrada: { modo: 'valor', centavos: auto.automaticoCentavos },
        editado: false,
        automaticoAnterior: auto.automaticoCentavos,
        modo: 'AUTO',
      };
  const r1 = motor.calcular(itensCarrinho, contexto, campo);
  const subtotais = itensCarrinho.map(subtotalDoItem);
  const alocados = alocarPeloMaiorResto(r1.descontoCentavos, subtotais).map(centavos);
  const ajustes: AjusteDaVendaV2[] = [];
  if (!campo.editado) {
    for (const p of r1.promocoesAplicadas) {
      ajustes.push({
        chave: `promocao:${p.id}`,
        tipo: 'PROMOCAO',
        refId: p.id,
        nome: p.nome,
        config: null,
        baseCentavos: r1.subtotalCentavos,
        valorCentavos: p.descontoCentavos,
        automatico: true,
      });
    }
    if (r1.formaCentavos > 0) {
      ajustes.push({
        chave: chaveDoAjusteV2('FORMA_PAGAMENTO', entrada.formaId),
        tipo: 'FORMA_PAGAMENTO',
        refId: entrada.formaId,
        nome: entrada.formaId,
        config: ajusteLigado(entrada.contexto.pagamentos, entrada.formaId, 'desconto'),
        baseCentavos: naoNegativo(subtrair(r1.subtotalCentavos, r1.promocoesCentavos)),
        valorCentavos: r1.formaCentavos,
        automatico: true,
      });
    }
  } else if (r1.descontoCentavos > 0) {
    ajustes.push({
      chave: 'manual',
      tipo: 'MANUAL',
      refId: null,
      nome: 'Desconto manual',
      config: entrada.descontoManual,
      baseCentavos: r1.subtotalCentavos,
      valorCentavos: r1.descontoCentavos,
      automatico: false,
    });
  }
  const { comissoes, comissaoCentavos } = comissaoParaCalculo(entrada.contexto.regra, r1.totalCentavos);
  const itens: ItemDaVendaV2[] = entrada.itens.map((orig, idx) => {
    const sub = subtotais[idx] ?? ZERO;
    const alloc = alocados[idx] ?? ZERO;
    return {
      produtoId: orig.produtoId,
      varianteId: orig.varianteId,
      produtoVersao: orig.produtoVersao,
      tipoProduto: orig.tipoProduto,
      nome: orig.nome,
      varianteDescricao: orig.varianteDescricao,
      categoriaId: orig.categoriaId,
      categoriaNome: orig.categoriaNome,
      colecaoId: orig.colecaoId,
      colecaoNome: orig.colecaoNome,
      unidade: orig.unidade,
      quantidade: orig.quantidade,
      precoTabelaCentavos: orig.precoTabelaCentavos,
      precoUnitarioCentavos: orig.precoUnitarioCentavos,
      origemPreco: orig.origemPreco,
      subtotalCentavos: sub,
      descontoAlocadoCentavos: alloc,
      totalCentavos: naoNegativo(subtrair(sub, alloc)),
    };
  });
  return {
    itens,
    ajustes,
    ajustesDaTela: paraAjustesDaTela(ajustes),
    comissoes,
    subtotalCentavos: r1.subtotalCentavos,
    descontoCentavos: r1.descontoCentavos,
    totalCentavos: r1.totalCentavos,
    taxaCentavos: r1.taxaCentavos,
    comissaoCentavos,
    liquidoCentavos: r1.liquidoCentavos,
    ...custoELucro(entrada.itens, r1.totalCentavos, r1.taxaCentavos, comissaoCentavos),
  };
}
