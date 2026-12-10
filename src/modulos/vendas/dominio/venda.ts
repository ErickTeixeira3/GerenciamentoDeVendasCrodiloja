// Venda gravada como o código novo a vê (F3-T02): ids em texto e dinheiro em centavos. O formato gravado (v1 até a
// M012) só aparece no mapper da infra. Edição e cancelamento partem daqui (F3-T04).
import type { Centavos } from '@plataforma/dominio/dinheiro';

export interface ItemDaVendaGravada {
  readonly produtoId: string;
  readonly nome: string;
  readonly quantidade: number;
  readonly precoUnitarioCentavos: Centavos;
  readonly subtotalCentavos: Centavos;
  readonly categoriaId: string | null;
  readonly colecaoId: string | null;
}

export interface VendaGravada {
  readonly id: string;
  readonly status: 'ativa' | 'cancelada';
  /** Versão para a concorrência otimista; as vendas v1 não têm e valem 0. */
  readonly versao: number;
  readonly registradaEm: Date | null;
  readonly origemId: string | null;
  readonly origemNome: string;
  readonly depositoId: string | null;
  readonly depositoNome: string;
  readonly formaPagamento: string;
  readonly itens: readonly ItemDaVendaGravada[];
  readonly subtotalCentavos: Centavos;
  readonly descontoCentavos: Centavos;
  readonly totalCentavos: Centavos;
  readonly observacoes: string;
}
