// Transferência entre depósitos v2 (F7-T07; A3): grava pares TRANSFERENCIA_SAIDA / TRANSFERENCIA_ENTRADA na
// auditoria `Reposicao`, em lotes de até `ITENS_POR_LOTE_DA_TRANSFERENCIA_V2` (5) variantes para caber no
// `TETO_DO_ESTOQUE_DELTA = 10` das regras do Firestore (2 movimentos por item).
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import {
  escreverOperacaoDeEstoque,
  zerarEstoqueDoDepositoV2,
  type DependenciasDoEstoqueV2,
  type MovimentoPlanejado,
} from './estoqueV2';

export interface ItemDaTransferencia {
  readonly produtoId: string;
  readonly varianteId?: string;
  readonly quantidade: unknown;
}

export interface TransferenciaDeEstoque {
  readonly origemId: string;
  readonly destinoId: string;
  readonly itens: readonly ItemDaTransferencia[];
  readonly motivo?: string;
}

export interface MovimentoDeEstoqueDto {
  readonly id: string;
  readonly produtoId: string;
  readonly varianteId: string;
  readonly depositoId: string;
  readonly delta: number;
  readonly tipo: string;
  readonly motivo: string;
  readonly uid: string;
  readonly em: Date | null;
}

/** Máximo de itens por lote (2 deltas por item ≤ teto `TETO_DO_ESTOQUE_DELTA = 10`). */
export const ITENS_POR_LOTE_DA_TRANSFERENCIA_V2 = 5;

export const DEPOSITOS_IGUAIS = 'estoque.depositosIguais';

/** Transfere `itens` com quantidade inteira positiva de `origemId` para `destinoId`. */
export async function transferirEstoqueV2(
  deps: DependenciasDoEstoqueV2,
  t: TransferenciaDeEstoque,
): Promise<Result<void>> {
  if (!t.origemId || !t.destinoId || t.origemId === t.destinoId) {
    return falha(erroApp(DEPOSITOS_IGUAIS, { detalhes: { origemId: t.origemId, destinoId: t.destinoId } }));
  }
  const motivo = (t.motivo ?? '').trim().slice(0, 500);
  const validos: { produtoId: string; varianteId: string; quantidade: number }[] = [];
  for (const item of t.itens) {
    const q = Number(item.quantidade);
    if (!Number.isInteger(q) || q < 0) {
      return falha(erroApp('estoque.quantidadeInvalida', { detalhes: { quantidade: item.quantidade } }));
    }
    if (!item.produtoId || q === 0) continue;
    validos.push({
      produtoId: item.produtoId,
      varianteId: item.varianteId || item.produtoId,
      quantidade: q,
    });
  }
  if (validos.length === 0) return sucesso(undefined);

  const confirmacoes: Promise<Result<void>>[] = [];
  for (let inicio = 0; inicio < validos.length; inicio += ITENS_POR_LOTE_DA_TRANSFERENCIA_V2) {
    const parte = validos.slice(inicio, inicio + ITENS_POR_LOTE_DA_TRANSFERENCIA_V2);
    const lote = deps.unidadeDeTrabalho.lote();
    const movimentos: MovimentoPlanejado[] = parte.flatMap((item) => [
      {
        produtoId: item.produtoId,
        varianteId: item.varianteId,
        depositoId: t.origemId,
        delta: -item.quantidade,
        tipo: 'TRANSFERENCIA_SAIDA',
        motivo,
      },
      {
        produtoId: item.produtoId,
        varianteId: item.varianteId,
        depositoId: t.destinoId,
        delta: item.quantidade,
        tipo: 'TRANSFERENCIA_ENTRADA',
        motivo,
      },
    ]);
    escreverOperacaoDeEstoque(
      deps,
      lote,
      {
        entidade: 'Reposicao',
        id: deps.geradorDeId.novoId(),
        acao: 'transferir',
        resumo: `Transferência entre depósitos: ${parte.length} produto(s)`,
      },
      movimentos,
    );
    const envio = lote.enviar();
    if (!envio.ok) return envio;
    confirmacoes.push(envio.valor.noServidor);
  }
  for (const r of await Promise.all(confirmacoes)) if (!r.ok) return r;
  return sucesso(undefined);
}

/** Ao excluir um depósito com transferência, move os saldos positivos ao destino e zera eventuais saldos negativos. */
export async function transferirTodosDoDepositoV2(
  deps: DependenciasDoEstoqueV2,
  origemId: string,
  destinoId: string,
  saldos: Readonly<Record<string, unknown>>,
): Promise<Result<void>> {
  const positivos: ItemDaTransferencia[] = [];
  const negativos: Record<string, number> = {};
  for (const [varianteId, raw] of Object.entries(saldos)) {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
    const qtd = Math.round(raw);
    if (qtd > 0) positivos.push({ produtoId: varianteId, varianteId, quantidade: qtd });
    else if (qtd < 0) negativos[varianteId] = qtd;
  }
  const mov = await transferirEstoqueV2(deps, {
    origemId,
    destinoId,
    itens: positivos,
    motivo: 'Transferência ao excluir depósito',
  });
  if (!mov.ok) return mov;
  return zerarEstoqueDoDepositoV2(deps, origemId, negativos);
}
