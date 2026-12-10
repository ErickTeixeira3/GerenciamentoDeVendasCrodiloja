// Estoque definido à mão, ajuste rápido e reposição em lote (F3-T04; EST-*). As escritas são as de hoje
// (updateProductStock, adjustProductStock e replenishStockBatch), com a base que a tela mostra (M3, até a M008) e o
// evento `EstoqueAjustado` no histórico do produto. A reposição vai em lotes de no máximo 400 itens: acima de 500, o
// lote único de hoje estourava o limite do Firestore. Cada gravação espera a confirmação do servidor, como hoje.
import type { DocumentosV1 } from '@plataforma/aplicacao/documentosV1';
import type { Lote, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { sucesso, type Result } from '@plataforma/dominio/erros';
import { ESTOQUE_AJUSTADO, type EstoqueAjustadoV1 } from '../dominio/eventos';
import { TODOS_OS_DEPOSITOS } from '../dominio/estoqueV1';
import type { EscritaV1, MovimentoV1 } from '../dominio/movimentosV1';
import { escreverMovimentoV1 } from './escritasV1';

export interface DependenciasDoEstoque {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  /** Os produtos do catálogo, onde o estoque v1 fica. */
  readonly produtos: DocumentosV1;
  readonly depositos: DocumentosV1;
}

/** Itens por lote da reposição (o limite do Firestore é 500 operações). */
export const ITENS_POR_LOTE_DA_REPOSICAO = 400;

const somar = (valor: number): EscritaV1 => ({ tipo: 'somar', valor });
const noDeposito = (depositoId: string | null): depositoId is string =>
  Boolean(depositoId) && depositoId !== TODOS_OS_DEPOSITOS;

async function enviarEConfirmar(lote: Lote): Promise<Result<void>> {
  const envio = lote.enviar();
  return envio.ok ? envio.valor.noServidor : envio;
}

function gravarMovimento(deps: DependenciasDoEstoque, lote: Lote, movimento: MovimentoV1, dados: EstoqueAjustadoV1) {
  const evento = ESTOQUE_AJUSTADO.criar(movimento.produtoId, dados);
  const extras = deps.produtos.camposDeEdicao({}, evento.auditoriaV1);
  escreverMovimentoV1(lote, deps.produtos.alvo(movimento.produtoId), movimento, extras);
}

export interface DefinicaoDeEstoque {
  readonly produtoId: string;
  readonly novo: number;
  readonly depositoId: string | null;
  /** O estoque que a tela mostrava no depósito; sem ele, o total não muda. */
  readonly estoqueNaTela: number | null;
}

/** No depósito, grava o número e soma ao total a diferença para o que a tela mostrava; sem depósito, grava o total. */
export function definirEstoqueV1(deps: DependenciasDoEstoque, d: DefinicaoDeEstoque): Promise<Result<void>> {
  const movimento: MovimentoV1 = noDeposito(d.depositoId)
    ? {
        produtoId: d.produtoId,
        total: typeof d.estoqueNaTela === 'number' ? somar(d.novo - d.estoqueNaTela) : null,
        deposito: { depositoId: d.depositoId, escrita: { tipo: 'definir', valor: d.novo } },
      }
    : { produtoId: d.produtoId, total: { tipo: 'definir', valor: d.novo }, deposito: null };
  const lote = deps.unidadeDeTrabalho.lote();
  gravarMovimento(deps, lote, movimento, {
    motivo: 'DEFINICAO',
    quantidade: d.novo,
    anterior: d.estoqueNaTela,
    depositoId: d.depositoId,
  });
  return enviarEConfirmar(lote);
}

export interface AjusteDeEstoque {
  readonly produtoId: string;
  readonly delta: number;
  readonly depositoId: string | null;
  readonly estoqueNaTela: number | null;
  /** O depósito já tem entrada própria no produto? Sem a informação, vem do produto no cache do aparelho. */
  readonly temEntrada: boolean | null;
}

/** Ajuste rápido (+/−): incremento no depósito com entrada; sem entrada, a base que a tela mostra + delta (M3). */
export async function ajustarEstoqueV1(deps: DependenciasDoEstoque, a: AjusteDeEstoque): Promise<Result<void>> {
  let deposito: MovimentoV1['deposito'] = null;
  if (noDeposito(a.depositoId)) {
    let temEntrada = a.temEntrada;
    let base = a.estoqueNaTela;
    if (temEntrada === null) {
      const produto = await deps.produtos.lerDoCache(a.produtoId);
      const mapa = (produto?.['estoquePorDeposito'] ?? {}) as Readonly<Record<string, unknown>>;
      temEntrada = mapa[a.depositoId] !== undefined;
      if (produto && !temEntrada && typeof base !== 'number') base = Number(produto['estoque']) || 0;
    }
    deposito = {
      depositoId: a.depositoId,
      escrita: temEntrada ? somar(a.delta) : { tipo: 'definir', valor: (base ?? 0) + a.delta },
    };
  }
  const lote = deps.unidadeDeTrabalho.lote();
  gravarMovimento(
    deps,
    lote,
    { produtoId: a.produtoId, total: somar(a.delta), deposito },
    { motivo: 'AJUSTE', quantidade: a.delta, anterior: a.estoqueNaTela, depositoId: a.depositoId },
  );
  return enviarEConfirmar(lote);
}

/** Item da reposição como a tela envia (`ProdutosManager`). */
export interface ItemDaReposicao {
  readonly produtoId: string;
  readonly quantidade: unknown;
  readonly currentDepositStock?: number | null;
  readonly hasExplicitDepositStock?: boolean | null;
}

/** Reposição em lote: ignora item sem produto e quantidade inválida ou zero; grava em lotes de até 400 itens. */
export async function reporEstoqueV1(
  deps: DependenciasDoEstoque,
  itens: readonly ItemDaReposicao[],
  depositoId: string | null,
): Promise<Result<void>> {
  const validos = itens.filter((i) => i.produtoId && !Number.isNaN(Number(i.quantidade)) && Number(i.quantidade) !== 0);
  const confirmacoes: Promise<Result<void>>[] = [];
  for (let inicio = 0; inicio < validos.length; inicio += ITENS_POR_LOTE_DA_REPOSICAO) {
    const lote = deps.unidadeDeTrabalho.lote();
    for (const item of validos.slice(inicio, inicio + ITENS_POR_LOTE_DA_REPOSICAO)) {
      const qtd = Number(item.quantidade);
      const atual = item.currentDepositStock;
      const escrita: EscritaV1 =
        item.hasExplicitDepositStock === false && typeof atual === 'number'
          ? { tipo: 'definir', valor: atual + qtd }
          : somar(qtd);
      gravarMovimento(
        deps,
        lote,
        {
          produtoId: item.produtoId,
          total: somar(qtd),
          deposito: noDeposito(depositoId) ? { depositoId, escrita } : null,
        },
        { motivo: 'REPOSICAO', quantidade: qtd, anterior: atual ?? null, depositoId },
      );
    }
    const envio = lote.enviar();
    if (!envio.ok) return envio;
    confirmacoes.push(envio.valor.noServidor);
  }
  for (const resultado of await Promise.all(confirmacoes)) if (!resultado.ok) return resultado;
  return sucesso(undefined);
}
