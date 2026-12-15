// A venda v2 no domínio (F6-T10.b, completada na F6-T02.e; D-12, D-13, D-43, D-52, D-55, D-60, D-75; plano §5.2,
// "Venda v2"): os campos de negócio de `Lojas/{l}/Vendas/{id}`, sem os metadados (versão, autor, horas do servidor),
// com os instantes em `Date`. O esquema (`../infra/esquemas.ts`) é a fonte do formato gravado; o mapper v2
// (`../infra/mapperV2.ts`) converte. Os contribuidores do lote de venda e os casos de uso v2 leem a venda por aqui.
import type { Ajuste } from '@plataforma/dominio/dinheiro';

export interface ItemDaVendaV2 {
  readonly produtoId: string;
  readonly varianteId: string;
  /** `null` só nas vendas antigas, gravadas antes das versões. */
  readonly produtoVersao: number | null;
  readonly tipoProduto: string;
  readonly nome: string;
  readonly varianteDescricao: string;
  readonly categoriaId: string | null;
  readonly categoriaNome: string | null;
  readonly colecaoId: string | null;
  readonly colecaoNome: string | null;
  readonly unidade: string;
  readonly quantidade: number;
  readonly precoTabelaCentavos: number;
  readonly precoUnitarioCentavos: number;
  readonly origemPreco: string;
  readonly subtotalCentavos: number;
  readonly descontoAlocadoCentavos: number;
  readonly totalCentavos: number;
}

export interface PagamentoDaVendaV2 {
  readonly forma: string;
  readonly valorCentavos: number;
  readonly parcelas: number;
  readonly transacao: null;
}

export interface EstoqueAplicadoV2 {
  readonly varianteId: string;
  readonly depositoId: string;
  readonly loteId: string | null;
  readonly quantidade: number;
}

/** Um ajuste da cascata, na ordem em que foi aplicado (`PROMOCAO`, `DESCONTO_REGRA`, `FORMA_PAGAMENTO`, `MANUAL`). */
export interface AjusteDaVendaV2 {
  readonly chave: string;
  readonly tipo: string;
  readonly refId: string | null;
  readonly nome: string;
  /** `null` só nos descontos das vendas antigas sem configuração conhecida (R-0012). */
  readonly config: Ajuste | null;
  readonly baseCentavos: number;
  readonly valorCentavos: number;
  readonly automatico: boolean;
}

export interface ComissaoDaVendaV2 {
  readonly tipo: string;
  readonly refId: string | null;
  /** `null` até a comissão por vendedor (E-09). */
  readonly beneficiarioUid: string | null;
  readonly config: Ajuste | null;
  readonly baseCentavos: number;
  readonly valorCentavos: number;
}

/** `{ id, versao }` da regra ou de uma promoção (D-75). */
export interface ReferenciaVersionadaV2 {
  readonly id: string;
  readonly versao: number;
}

/** As versões usadas no cálculo, com todas as promoções ativas no momento (de qualquer origem). */
export interface ContextoPrecoV2 {
  readonly regra: ReferenciaVersionadaV2 | null;
  readonly promocoes: readonly ReferenciaVersionadaV2[];
  readonly pagamentos: { readonly versao: number } | null;
}

export interface CancelamentoDaVendaV2 {
  readonly em: Date;
  readonly porUid: string;
  readonly motivo: string;
}

export type SituacaoDaVendaV2 = 'ativa' | 'cancelada';

/** A venda v2 inteira, sem os metadados. */
export interface VendaV2 {
  // Identificação
  readonly codigo: string;
  readonly status: SituacaoDaVendaV2 | (string & {});
  /** Relógio do aparelho no momento da venda (vale também offline). */
  readonly registradaEm: Date;
  readonly vendedorUid: string;
  readonly vendedorNome: string;
  /** `null` só nas vendas antigas. */
  readonly appVersao: string | null;
  readonly versaoMotor: string;
  readonly canal: string;
  // Contexto
  readonly origemId: string;
  readonly origemNome: string;
  readonly edicaoId: string | null;
  readonly depositoId: string;
  readonly depositoNome: string;
  readonly caixaId: null;
  readonly pagamentos: readonly PagamentoDaVendaV2[];
  /** `null` só nas vendas antigas. */
  readonly contextoPreco: ContextoPrecoV2 | null;
  readonly descontosDesligados: readonly string[];
  readonly clienteId: null;
  readonly documentoFiscal: null;
  // Linhas e cálculo
  readonly itens: readonly ItemDaVendaV2[];
  readonly ajustes: readonly AjusteDaVendaV2[];
  readonly comissoes: readonly ComissaoDaVendaV2[];
  // Totais
  readonly subtotalCentavos: number;
  readonly descontoCentavos: number;
  readonly totalCentavos: number;
  readonly taxaCentavos: number;
  readonly comissaoCentavos: number;
  /** `total − taxa`: pode ficar negativo. */
  readonly liquidoCentavos: number;
  readonly itensQtd: number;
  // Estoque (D-43): o que a versão atual baixou; vazio na cancelada.
  readonly estoqueAplicado: readonly EstoqueAplicadoV2[];
  // Consulta
  readonly categoriaIds: readonly string[];
  readonly colecaoIds: readonly string[];
  readonly semCategoria: boolean;
  readonly semColecao: boolean;
  // Outros
  readonly observacoes: string;
  readonly cancelamento: CancelamentoDaVendaV2 | null;
  /** `true` nas vendas criadas pela M012 a partir das da raiz. */
  readonly legado: boolean;
}

/** O canal das vendas do PDV (E-08). */
export const CANAL_PDV = 'pdv';
