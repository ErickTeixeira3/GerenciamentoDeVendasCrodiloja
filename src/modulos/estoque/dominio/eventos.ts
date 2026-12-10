// Eventos do estoque (F3-T10; D-69). Versão 1: os textos do histórico do produto de hoje (updateProductStock,
// adjustProductStock, replenishStockBatch e o estorno do deleteSale). A venda não grava histórico no produto.
import { definirEvento, type EventoDeDominio } from '@plataforma/dominio/eventos';

const naTela = (depositoId: string | null) => depositoId || 'all';
const comSinal = (n: number) => (n > 0 ? `+${n}` : String(n));

export type EstoqueAjustadoV1 =
  | {
      readonly motivo: 'DEFINICAO' | 'AJUSTE' | 'REPOSICAO';
      readonly quantidade: number;
      /** O estoque que a tela mostrava, quando ela o informa. */
      readonly anterior: number | null;
      readonly depositoId: string | null;
    }
  | { readonly motivo: 'ESTORNO_VENDA'; readonly quantidade: number; readonly vendaId: string };

export const ESTOQUE_AJUSTADO = definirEvento<'EstoqueAjustado', EstoqueAjustadoV1>({
  tipo: 'EstoqueAjustado',
  versao: 1,
  dono: 'estoque',
  auditoriaV1: (d) => {
    switch (d.motivo) {
      case 'DEFINICAO': {
        const noDeposito = d.depositoId && d.depositoId !== 'all' ? ` (depósito: ${d.depositoId})` : '';
        return {
          acao: 'ESTOQUE_MANUAL',
          detalhes: `Estoque definido manualmente para ${d.quantidade}${noDeposito}`,
          alteracoes: { de: d.anterior, para: d.quantidade, depositoId: naTela(d.depositoId) },
        };
      }
      case 'AJUSTE':
        return {
          acao: 'AJUSTE_ESTOQUE',
          detalhes: `Ajuste rápido de estoque (${comSinal(d.quantidade)})`,
          alteracoes: { delta: d.quantidade, estoqueAnterior: d.anterior, depositoId: naTela(d.depositoId) },
        };
      case 'REPOSICAO':
        return {
          acao: 'REPOSICAO_LOTE',
          detalhes: `Reposição em lote (${comSinal(d.quantidade)} un.)`,
          alteracoes: {
            quantidadeAdicionada: d.quantidade,
            estoqueAnterior: d.anterior,
            depositoId: naTela(d.depositoId),
          },
        };
      case 'ESTORNO_VENDA':
        return {
          acao: 'ESTORNO_VENDA',
          detalhes: `Estorno de +${d.quantidade} un. por cancelamento de venda (${d.vendaId})`,
          alteracoes: { vendaId: d.vendaId, quantidadeEstornada: d.quantidade },
        };
    }
  },
});

export type EventoDoEstoqueV1 = EventoDeDominio<'EstoqueAjustado', EstoqueAjustadoV1>;

export const EVENTOS_DO_ESTOQUE = [ESTOQUE_AJUSTADO] as const;
