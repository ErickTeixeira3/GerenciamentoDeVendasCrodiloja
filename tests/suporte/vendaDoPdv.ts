// Venda do PDV e edição v2 de teste (F13-T06; D-97, B): o que o PDV e a edição do histórico mandam aos casos de uso
// `registrar` e `editar`, calculado pelos mesmos motores da tela (`calcularCheckoutV2` e `calcularEdicaoV2`). Os testes
// que antes mandavam o formato da tela de hoje mandam isto, com os mesmos números esperados. Os preços são os da
// tabela, e o custo é 0 (o repositório lê o custo do produto).
import type { ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Promocao } from '@modulos/promocoes/publico/dominio';
import type { EdicaoDaVendaV2 } from '@modulos/vendas/publico/aplicacao';
import {
  calcularCheckoutV2,
  calcularEdicaoV2,
  vendaDoPdvV2,
  type ItemDoCarrinho,
  type ItemEditavelV2,
  type VendaDoPdvV2,
} from '@modulos/vendas/publico/dominio';
import { centavos, ZERO, type Ajuste } from '@plataforma/dominio/dinheiro';
import { REGISTROS } from './registros';

/** Uma linha do carrinho ou da edição: o produto, a quantidade e o preço de tabela em centavos. */
export interface LinhaDeTeste {
  readonly produtoId: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly precoCentavos: number;
  readonly categoriaId?: string | null;
  readonly colecaoId?: string | null;
}

interface OrigemDeTeste {
  readonly id: string;
  readonly nome?: string;
}

export interface VendaDoPdvDeTeste {
  readonly origem: OrigemDeTeste;
  /** Sem depósito, o repositório usa o padrão da loja. */
  readonly deposito?: { readonly depositoId: string | null; readonly depositoNome: string | null };
  readonly linhas: readonly LinhaDeTeste[];
  readonly regra?: RegraDePreco | null;
  readonly promocoes?: readonly Promocao[];
  readonly pagamentos?: ConfigDePagamentos;
  readonly formaId?: string;
  readonly descontoManual?: Ajuste | null;
  readonly descontosDesligados?: readonly string[];
  readonly observacoes?: string;
  readonly criadoPor?: string;
}

const itemDoCarrinho = (l: LinhaDeTeste): ItemDoCarrinho => ({
  produtoId: l.produtoId,
  nome: l.nome,
  quantidade: l.quantidade,
  preco: {
    precoUnitarioCentavos: centavos(l.precoCentavos),
    precoTabelaCentavos: centavos(l.precoCentavos),
    origemPreco: 'TABELA',
    regraId: null,
    regraNome: null,
  },
  precoCustoCentavos: ZERO,
  categoriaId: l.categoriaId || null,
  colecaoId: l.colecaoId || null,
});

/** A venda do PDV (`vendaDoPdvV2` sobre o `calcularCheckoutV2`), como o PDV a manda ao `registrar`. */
export function vendaDoPdvDeTeste(v: VendaDoPdvDeTeste): VendaDoPdvV2 {
  const regra = v.regra ?? null;
  const formaId = v.formaId ?? 'pix';
  const descontosDesligados = v.descontosDesligados ?? [];
  const checkout = calcularCheckoutV2(v.linhas.map(itemDoCarrinho), {
    contexto: {
      origemId: v.origem.id,
      regra,
      promocoes: v.promocoes ?? [],
      pagamentos: v.pagamentos ?? {},
      formaId,
    },
    descontoManual: v.descontoManual ?? null,
    descontosDesligados,
    estrategiasDePromocao: REGISTROS.estrategiasDePromocao,
    formas: REGISTROS.formasDePagamento,
  });
  return vendaDoPdvV2(checkout, {
    origem: { id: v.origem.id, nome: v.origem.nome ?? '' },
    deposito: v.deposito ?? { depositoId: null, depositoNome: null },
    regra,
    formaId,
    descontosDesligados,
    observacoes: v.observacoes ?? '',
    criadoPor: v.criadoPor ?? '',
  });
}

export interface EdicaoDeTeste {
  readonly origem: OrigemDeTeste;
  /** A origem gravada na venda; outra que não a `origem` marca a troca de origem. Padrão: a própria `origem`. */
  readonly origemOriginalId?: string;
  readonly linhas: readonly LinhaDeTeste[];
  readonly formaPagamento?: string;
  /** A forma gravada na venda; outra que não a `formaPagamento` recalcula a taxa. Padrão: a própria forma. */
  readonly formaOriginal?: string;
  /** O desconto digitado na edição; sem ele, vale o desconto gravado (`descontoOriginalCentavos`). */
  readonly descontoManual?: Ajuste | null;
  readonly descontoOriginalCentavos?: number;
  readonly taxaOriginalCentavos?: number;
  readonly comissaoOriginalCentavos?: number;
  readonly regra?: RegraDePreco | null;
  readonly pagamentos?: ConfigDePagamentos;
  readonly descontosDesligados?: readonly string[];
  readonly versaoEsperada?: number | null;
  readonly depositoId?: string | null;
  readonly observacoes?: string;
}

const itemEditavel = (l: LinhaDeTeste): ItemEditavelV2 => ({
  produtoId: l.produtoId,
  varianteId: l.produtoId,
  produtoVersao: 1,
  tipoProduto: 'simples',
  nome: l.nome,
  varianteDescricao: '',
  categoriaId: l.categoriaId || null,
  categoriaNome: null,
  colecaoId: l.colecaoId || null,
  colecaoNome: null,
  unidade: 'un',
  quantidade: l.quantidade,
  precoTabelaCentavos: centavos(l.precoCentavos),
  precoUnitarioCentavos: centavos(l.precoCentavos),
  origemPreco: 'TABELA',
  custoUnitarioCentavos: ZERO,
});

/**
 * A edição v2 (`EdicaoDaVendaV2`) de uma venda sem contexto histórico, calculada pelo `calcularEdicaoV2` como a tela
 * do histórico a calcula: o desconto gravado fica, salvo o digitado; a taxa só muda com a forma; a comissão gravada
 * fica, salvo na troca de origem, em que vale a da regra da origem nova.
 */
export function edicaoDeTeste(e: EdicaoDeTeste): EdicaoDaVendaV2 {
  const formaPagamento = e.formaPagamento ?? 'pix';
  const origemOriginalId = e.origemOriginalId ?? e.origem.id;
  const descontosDesligados = e.descontosDesligados ?? [];
  const calculo = calcularEdicaoV2(
    {
      legado: true,
      versaoMotor: 'checkout@1',
      semContextoHistorico: true,
      origemId: e.origem.id,
      origemOriginalId,
      formaId: formaPagamento,
      formaOriginalId: e.formaOriginal ?? formaPagamento,
      itens: e.linhas.map(itemEditavel),
      descontoManual: e.descontoManual ?? null,
      descontoOriginalCentavos: centavos(e.descontoOriginalCentavos ?? 0),
      taxaOriginalCentavos: centavos(e.taxaOriginalCentavos ?? 0),
      comissaoOriginalCentavos: centavos(e.comissaoOriginalCentavos ?? 0),
      descontosDesligados,
      descontoEditadoManualmente: e.descontoManual !== undefined,
      ajustesOriginais: [],
      contexto: { regra: e.regra ?? null, promocoes: [], pagamentos: e.pagamentos ?? {} },
    },
    REGISTROS,
  );
  return {
    versaoEsperada: e.versaoEsperada ?? null,
    origemId: e.origem.id,
    origemNome: e.origem.nome ?? '',
    origemAlterada: origemOriginalId !== e.origem.id,
    ...(e.depositoId !== undefined ? { depositoId: e.depositoId } : {}),
    formaPagamento,
    observacoes: e.observacoes ?? '',
    descontosDesligados,
    calculo: {
      itens: calculo.itens,
      ajustes: calculo.ajustes,
      comissoes: calculo.comissoes,
      subtotalCentavos: calculo.subtotalCentavos,
      descontoCentavos: calculo.descontoCentavos,
      totalCentavos: calculo.totalCentavos,
      taxaCentavos: calculo.taxaCentavos,
      comissaoCentavos: calculo.comissaoCentavos,
      liquidoCentavos: calculo.liquidoCentavos,
    },
  };
}
