// Leitura tolerante do documento da venda v1 para os casos de uso (F3-T04): os itens e o depósito.
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';

export interface LinhaDaVenda {
  readonly produtoId: string;
  readonly nome?: string;
  readonly quantidade: unknown;
}

export const linhasDaVenda = (venda: Dados): readonly LinhaDaVenda[] =>
  (Array.isArray(venda['itens']) ? venda['itens'] : []) as readonly LinhaDaVenda[];

export const depositoDaVenda = (venda: Dados): string | null =>
  typeof venda['depositoId'] === 'string' && venda['depositoId'] ? venda['depositoId'] : null;
