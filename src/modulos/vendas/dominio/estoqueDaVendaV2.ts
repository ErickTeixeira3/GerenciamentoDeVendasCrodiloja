// O estoque da venda v2 (F6-T02.e; D-43, D-61; E-11 e E-13 preparadas; plano §5.7, item 8). O `estoqueAplicado` de
// uma versão da venda sai das linhas pelo tipo de cada produto (`planejarEstoqueAplicado`, do estoque: um kit baixaria
// os componentes); o registro, a edição e o cancelamento gravam só a diferença entre o aplicado antes e o de agora,
// por (variante, depósito, lote). A mesma conta serve à prévia da tela (corrige VENEDI-09 quando a F7-T04 a usar).
import { planejarEstoqueAplicado, type ContextoDaBaixa } from '@modulos/estoque/publico/dominio';
import type { ProdutoParaBaixa, TipoDeProduto } from '@modulos/catalogo/publico/dominio';
import { quantidade } from '@plataforma/dominio/quantidade';
import type { Registro } from '@plataforma/registros/registro';
import type { EstoqueAplicadoV2, ItemDaVendaV2 } from './vendaV2';

/** O efeito de uma operação num (variante, depósito, lote): negativo baixa, positivo devolve. */
export interface DeltaDeEstoqueV2 {
  readonly varianteId: string;
  readonly depositoId: string;
  readonly loteId: string | null;
  readonly delta: number;
}

/** O produto de uma linha quando ele não está no cache: simples, do tipo gravado no item, controlando estoque. */
export const produtoDaLinhaV2 = (item: Pick<ItemDaVendaV2, 'tipoProduto'>): ProdutoParaBaixa => ({
  tipo: item.tipoProduto,
  controlaEstoque: true,
  componentes: [],
});

/** Opções de controle e política de saída de lote (E-13), opcionais até o módulo de lotes existir. */
export type ContextoDeLoteDaVendaV2 = Omit<ContextoDaBaixa, 'depositoId' | 'tipos'>;

/**
 * O `estoqueAplicado` das linhas no depósito da venda: cada linha passa pelo tipo do produto (`produtos`, do cache;
 * sem ele, `produtoDaLinhaV2`) e, opcionalmente, pelo contexto de lotes (`lotes`, D-61/E-13).
 */
export function estoqueAplicadoDaVendaV2(
  itens: readonly ItemDaVendaV2[],
  depositoId: string,
  produtos: ReadonlyMap<string, ProdutoParaBaixa> = new Map(),
  tipos?: Registro<TipoDeProduto>,
  lotes?: ContextoDeLoteDaVendaV2,
): EstoqueAplicadoV2[] {
  return planejarEstoqueAplicado(
    itens.map((item) => ({
      produto: produtos.get(item.produtoId) ?? produtoDaLinhaV2(item),
      varianteId: item.varianteId,
      quantidade: quantidade(item.quantidade),
    })),
    { depositoId, controlaLote: () => false, ...lotes, ...(tipos ? { tipos } : {}) },
  );
}

/**
 * A diferença de estoque entre duas versões da venda: o que a anterior baixou volta (+) e o que a nova baixa sai (−),
 * por (variante, depósito, lote), sem as somas zero. Registro: `anterior` vazio; cancelamento: `nova` vazia.
 */
export function diferencaDeEstoqueV2(
  anterior: readonly EstoqueAplicadoV2[],
  nova: readonly EstoqueAplicadoV2[],
): DeltaDeEstoqueV2[] {
  const deltas = new Map<string, DeltaDeEstoqueV2>();
  const somar = (e: EstoqueAplicadoV2, sinal: 1 | -1) => {
    const chave = JSON.stringify([e.varianteId, e.depositoId, e.loteId]);
    const atual = deltas.get(chave)?.delta ?? 0;
    deltas.set(chave, {
      varianteId: e.varianteId,
      depositoId: e.depositoId,
      loteId: e.loteId,
      delta: atual + sinal * e.quantidade,
    });
  };
  for (const e of anterior) somar(e, 1);
  for (const e of nova) somar(e, -1);
  return [...deltas.values()].filter((d) => d.delta !== 0);
}
