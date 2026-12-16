// Resultado do checkout@2 → payload estruturado do PDV para registro da venda v2 (F7-T02; D-12, D-55, §5.2).
// Mantém os centavos exatos, ajustes aplicados (sem o campo `desligado` de UI), chaves desligadas e alocações por item.
import type { RegraDePreco } from '@modulos/precificacao/publico/dominio';
import type { Centavos } from '@plataforma/dominio/dinheiro';
import type { AjusteDaVendaV2, ComissaoDaVendaV2 } from '../vendaV2';
import type { DepositoResumido } from './checkoutV1';
import type { ResultadoDoCheckoutV2 } from './checkoutV2';

const ORIGEM_PRECO_V2: Readonly<Record<string, string>> = {
  TABELA_PADRAO: 'TABELA',
  REGRA_ORIGEM_PRODUTO: 'REGRA_PRODUTO',
  REGRA_ORIGEM_COLECAO: 'REGRA_COLECAO',
  REGRA_ORIGEM_CATEGORIA: 'REGRA_CATEGORIA',
  EDICAO_MANUAL: 'MANUAL',
  TABELA: 'TABELA',
  REGRA_PRODUTO: 'REGRA_PRODUTO',
  REGRA_COLECAO: 'REGRA_COLECAO',
  REGRA_CATEGORIA: 'REGRA_CATEGORIA',
  MANUAL: 'MANUAL',
};

export interface ItemDoPdvV2 {
  readonly produtoId: string;
  readonly nome: string;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
  readonly quantidade: number;
  readonly precoTabelaCentavos: Centavos;
  readonly precoUnitarioCentavos: Centavos;
  readonly origemPreco: string;
  readonly subtotalCentavos: Centavos;
  readonly descontoAlocadoCentavos: Centavos;
  readonly totalCentavos: Centavos;
}

export interface VendaDoPdvV2 extends Record<string, unknown> {
  readonly versaoMotor: 'checkout@2';
  readonly origemId: string;
  readonly origemNome: string;
  readonly depositoId: string | null;
  readonly depositoNome: string | null;
  readonly regraPrecoId: string | null;
  readonly formaPagamento: string;
  readonly descontosDesligados: readonly string[];
  readonly itens: readonly ItemDoPdvV2[];
  readonly ajustes: readonly AjusteDaVendaV2[];
  readonly comissoes: readonly ComissaoDaVendaV2[];
  readonly subtotalCentavos: Centavos;
  readonly descontoCentavos: Centavos;
  readonly totalCentavos: Centavos;
  readonly taxaCentavos: Centavos;
  readonly comissaoCentavos: Centavos;
  readonly liquidoCentavos: Centavos;
  readonly itensQtd: number;
  readonly observacoes: string;
  readonly criadoPor: string;
}

export interface ContextoDaVendaDoPdvV2 {
  readonly origem: { readonly id: string; readonly nome: string };
  readonly deposito: { readonly depositoId: string | null; readonly depositoNome: string | null };
  readonly regra: RegraDePreco | null;
  readonly formaId: string;
  readonly descontosDesligados: readonly string[];
  readonly observacoes: string;
  readonly criadoPor: string;
}

/** Monta os dados da venda `checkout@2` do PDV, prontos para o repositório v2 persistir. */
export function vendaDoPdvV2(checkout: ResultadoDoCheckoutV2, contexto: ContextoDaVendaDoPdvV2): VendaDoPdvV2 {
  const ajustes: AjusteDaVendaV2[] = checkout.ajustes
    .filter((a) => !a.desligado && a.valorCentavos > 0)
    .map(({ chave, tipo, refId, nome, config, baseCentavos, valorCentavos, automatico }) => ({
      chave,
      tipo,
      refId,
      nome,
      config,
      baseCentavos,
      valorCentavos,
      automatico,
    }));

  const itens: ItemDoPdvV2[] = checkout.itens.map((item) => ({
    produtoId: item.produtoId,
    nome: item.nome,
    categoriaId: item.categoriaId,
    colecaoId: item.colecaoId,
    quantidade: item.quantidade,
    precoTabelaCentavos: item.preco.precoTabelaCentavos,
    precoUnitarioCentavos: item.preco.precoUnitarioCentavos,
    origemPreco: ORIGEM_PRECO_V2[item.preco.origemPreco] ?? 'TABELA',
    subtotalCentavos: item.subtotalCentavos,
    descontoAlocadoCentavos: item.descontoAlocadoCentavos,
    totalCentavos: item.totalCentavos,
  }));

  return {
    versaoMotor: 'checkout@2',
    origemId: contexto.origem.id,
    origemNome: contexto.origem.nome,
    depositoId: contexto.deposito.depositoId,
    depositoNome: contexto.deposito.depositoNome,
    regraPrecoId: contexto.regra?.id ?? null,
    formaPagamento: contexto.formaId,
    descontosDesligados: [...contexto.descontosDesligados],
    itens,
    ajustes,
    comissoes: [...checkout.comissoes],
    subtotalCentavos: checkout.subtotalCentavos,
    descontoCentavos: checkout.descontoCentavos,
    totalCentavos: checkout.totalCentavos,
    taxaCentavos: checkout.taxaCentavos,
    comissaoCentavos: checkout.comissaoCentavos,
    liquidoCentavos: checkout.liquidoCentavos,
    itensQtd: itens.reduce((t, i) => t + i.quantidade, 0),
    observacoes: contexto.observacoes.trim(),
    criadoPor: contexto.criadoPor,
  };
}

export type { DepositoResumido };
