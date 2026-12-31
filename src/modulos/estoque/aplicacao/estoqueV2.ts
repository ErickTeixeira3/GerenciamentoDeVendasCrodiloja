// Estoque v2 (F6-T02.c; D-33, D-43, D-51, D-74; plano §5.1 a §5.3): `Estoques/{depositoId}.porVariante` só por
// incremento, com `ultimaOperacao`; cada operação fora de venda grava os `MovimentosEstoque` e uma auditoria com o
// `estoqueDelta`, no mesmo lote ou transação. Os casos de uso recebem a tela de hoje (D-84): `DefinicaoDeEstoque`,
// `AjusteDeEstoque` e `ItemDaReposicao`, com o produto simples, cuja variante única tem o id do produto (D-51).
// - Ajuste e reposição: lote, com a confirmação do servidor, como hoje. O depósito sem entrada não precisa mais da
//   base que a tela mostrava (M3): a variante ausente vale 0 e o saldo só muda pelo delta.
// - Definir: transação (D-43), que lê o saldo no servidor e grava a diferença; exige conexão.
// - Sem depósito (`null` ou `''`, a tela em "todos"): o depósito padrão da loja (`Configuracoes/estoque`, A3 e M14).
// - Cada operação publica o `EstoqueAjustado` depois de gravada no aparelho, como a venda (F15-T05.g, AF-76; D-69).
import type { ContadoresV2, DeltasDoContador, EstoqueDelta, RegistrosV2 } from '@plataforma/aplicacao/documentosV2';
import type { GeradorDeId, Relogio } from '@plataforma/aplicacao/portas';
import type { Alvo, Escritas, UnidadeDeTrabalho } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { idDaAuditoria } from '@plataforma/dominio/auditoria';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import { ESTOQUE_AJUSTADO, type EventoEstoqueAjustado } from '../dominio/eventos';

export interface DefinicaoDeEstoque {
  readonly produtoId: string;
  readonly novo: number;
  readonly depositoId: string | null;
  /** O estoque que a tela mostrava no depósito; sem ele, o total não muda. */
  readonly estoqueNaTela: number | null;
}

export interface AjusteDeEstoque {
  readonly produtoId: string;
  readonly delta: number;
  readonly depositoId: string | null;
  readonly estoqueNaTela: number | null;
  /** O depósito já tem entrada própria no produto? Sem a informação, vem do produto no cache do aparelho. */
  readonly temEntrada: boolean | null;
}

/** Item da reposição como a tela envia (`ProdutosManager`). */
export interface ItemDaReposicao {
  readonly produtoId: string;
  readonly quantidade: unknown;
  readonly currentDepositStock?: number | null;
  readonly hasExplicitDepositStock?: boolean | null;
}

/** Máximo de variantes por lote de reposição v2 (cabe no `TETO_DO_ESTOQUE_DELTA` das regras, F6-T06.b e F11-T02). */
export const ITENS_POR_LOTE_DA_REPOSICAO_V2 = 10;

/** Sem depósito escolhido e sem depósito padrão na loja: não há onde guardar o estoque. */
export const SEM_DEPOSITO = 'estoque.semDeposito';

export interface DependenciasDoEstoqueV2 {
  readonly unidadeDeTrabalho: UnidadeDeTrabalho;
  readonly relogio: Relogio;
  readonly geradorDeId: GeradorDeId;
  readonly lojaId: string;
  readonly appVersao: string;
  /** `empresa/Estoques`, um contador por depósito. */
  readonly estoques: ContadoresV2;
  readonly alvoDoEstoque: (depositoId: string) => Alvo;
  /** `empresa/MovimentosEstoque`, registro só de criação. */
  readonly movimentos: RegistrosV2;
  /** `empresa/Auditoria`: a auditoria da operação, que não tem entidade editável (plano §5.1). */
  readonly auditoria: RegistrosV2;
  /** O depósito padrão da loja, do cache do aparelho (`null` se não houver). */
  readonly depositoPadrao: () => Promise<string | null>;
  /** Entrega o evento aos assinantes, depois da gravação no aparelho (D-69). */
  readonly publicar: (evento: EventoDeDominio) => void;
}

/**
 * Soma os `deltas` aos documentos `Estoques/{depositoId}`, um incremento por depósito (D-43), com a operação que os
 * mudou (`ultimaOperacao`, a auditoria do lote). Os deltas da mesma variante se somam; a soma zero não é gravada. É a
 * função que a venda v2 usa (F6-T02.e) no lote dela.
 */
export function aplicarDeltasDeEstoqueV2(
  escritas: Escritas,
  estoques: ContadoresV2,
  deltas: readonly EstoqueDelta[],
  ultimaOperacao: string,
): void {
  const porDeposito = new Map<
    string,
    { porVariante: Record<string, number>; porLote: Record<string, Record<string, number>> }
  >();
  for (const d of deltas) {
    if (!Number.isInteger(d.delta)) throw new Error(`Estoque: delta não inteiro (${String(d.delta)})`);
    const grupo = porDeposito.get(d.depositoId) ?? { porVariante: {}, porLote: {} };
    grupo.porVariante[d.varianteId] = (grupo.porVariante[d.varianteId] ?? 0) + d.delta;
    if (d.loteId !== null) {
      const lotes = (grupo.porLote[d.varianteId] ??= {});
      lotes[d.loteId] = (lotes[d.loteId] ?? 0) + d.delta;
    }
    porDeposito.set(d.depositoId, grupo);
  }
  for (const [depositoId, grupo] of porDeposito) {
    const semZeros = (mapa: Record<string, number>) =>
      Object.fromEntries(Object.entries(mapa).filter(([, n]) => n !== 0));
    const porVariante = semZeros(grupo.porVariante);
    const porLote = Object.fromEntries(
      Object.entries(grupo.porLote)
        .map(([variante, lotes]) => [variante, semZeros(lotes)] as const)
        .filter(([, lotes]) => Object.keys(lotes).length > 0),
    );
    if (Object.keys(porVariante).length === 0 && Object.keys(porLote).length === 0) continue;
    const incrementos: Record<string, DeltasDoContador> = {};
    if (Object.keys(porVariante).length > 0) incrementos['porVariante'] = porVariante;
    if (Object.keys(porLote).length > 0) incrementos['porLote'] = porLote;
    estoques.incrementar(escritas, depositoId, incrementos, ultimaOperacao);
  }
}

/** Um movimento fora de venda, como o caso de uso o planeja. */
export interface MovimentoPlanejado {
  readonly produtoId: string;
  readonly varianteId: string;
  readonly depositoId: string;
  readonly delta: number;
  readonly tipo: 'AJUSTE' | 'DEFINICAO' | 'REPOSICAO' | 'TRANSFERENCIA_SAIDA' | 'TRANSFERENCIA_ENTRADA';
  readonly motivo: string;
}

/** A operação: um movimento só (`Movimento-{id}-1`) ou uma reposição (`Reposicao-{id}-1`, os movimentos com `refId`). */
interface OperacaoDeEstoque {
  readonly entidade: 'Movimento' | 'Reposicao';
  readonly id: string;
  readonly acao: string;
  readonly resumo: string;
}

/**
 * Grava os movimentos, a auditoria da operação e os incrementos; devolve o evento, que quem chama publica depois da
 * gravação (`deps.publicar`).
 */
export function escreverOperacaoDeEstoque(
  deps: DependenciasDoEstoqueV2,
  escritas: Escritas,
  operacao: OperacaoDeEstoque,
  movimentos: readonly MovimentoPlanejado[],
): EventoEstoqueAjustado {
  const auditoriaId = idDaAuditoria(operacao.entidade, operacao.id, 1);
  const evento = ESTOQUE_AJUSTADO.criar(operacao.id, {
    acao: operacao.acao,
    resumo: operacao.resumo,
    lojaId: deps.lojaId,
    movimentos,
  });
  const registradoEm = deps.relogio.agora();
  const unico = operacao.entidade === 'Movimento';
  // O primeiro movimento leva o id da operação, que a auditoria confere nas regras (AF-15, F12-T02); os outros, `{id}-{n}`.
  for (const [i, m] of movimentos.entries()) {
    deps.movimentos.registrar(
      escritas,
      {
        produtoId: m.produtoId,
        varianteId: m.varianteId,
        depositoId: m.depositoId,
        loteId: null,
        lojaId: deps.lojaId,
        delta: m.delta,
        tipo: m.tipo,
        motivo: m.motivo,
        refId: unico ? null : operacao.id,
        registradoEm,
      },
      i === 0 ? operacao.id : `${operacao.id}-${i}`,
    );
  }
  const estoqueDelta: EstoqueDelta[] = movimentos.map((m) => ({
    varianteId: m.varianteId,
    depositoId: m.depositoId,
    loteId: null,
    delta: m.delta,
  }));
  deps.auditoria.registrar(
    escritas,
    {
      entidade: operacao.entidade,
      entidadeId: operacao.id,
      lojaId: deps.lojaId,
      acao: operacao.acao,
      evento: evento.tipo,
      versao: 1,
      appVersao: deps.appVersao,
      origem: 'app',
      resumo: evento.resumo,
      alteracoes: null,
      estoqueDelta,
    },
    auditoriaId,
  );
  aplicarDeltasDeEstoqueV2(escritas, deps.estoques, estoqueDelta, auditoriaId);
  return evento;
}

/** O depósito da operação: o escolhido, senão o padrão da loja. */
export async function depositoDaOperacao(
  deps: Pick<DependenciasDoEstoqueV2, 'depositoPadrao'>,
  depositoId: string | null,
): Promise<Result<string>> {
  if (depositoId) return sucesso(depositoId);
  const padrao = await deps.depositoPadrao();
  return padrao ? sucesso(padrao) : falha(erroApp(SEM_DEPOSITO));
}

/**
 * Uma operação num lote próprio: envia, publica o evento dela e devolve a confirmação do servidor. A falha é a de antes
 * de sair do aparelho.
 */
export function enviarOperacaoDeEstoque(
  deps: DependenciasDoEstoqueV2,
  operacao: OperacaoDeEstoque,
  movimentos: readonly MovimentoPlanejado[],
): Result<{ readonly noServidor: Promise<Result<void>> }> {
  const lote = deps.unidadeDeTrabalho.lote();
  const evento = escreverOperacaoDeEstoque(deps, lote, operacao, movimentos);
  const envio = lote.enviar();
  if (envio.ok) deps.publicar(evento);
  return envio;
}

const comSinal = (n: number) => (n > 0 ? `+${n}` : String(n));

/** "Definir X" (D-43): em transação, lê o saldo do depósito no servidor e grava a diferença como movimento. */
export async function definirEstoqueV2(deps: DependenciasDoEstoqueV2, d: DefinicaoDeEstoque): Promise<Result<void>> {
  if (!Number.isInteger(d.novo)) return falha(erroApp('estoque.quantidadeInvalida', { detalhes: { novo: d.novo } }));
  const deposito = await depositoDaOperacao(deps, d.depositoId);
  if (!deposito.ok) return deposito;
  const depositoId = deposito.valor;
  let evento: EventoDeDominio | null = null;
  const resultado = await deps.unidadeDeTrabalho.emTransacao(async (t) => {
    evento = null;
    const estoque = await t.ler(deps.alvoDoEstoque(depositoId));
    const porVariante = (estoque?.['porVariante'] ?? {}) as Readonly<Record<string, unknown>>;
    const atual = typeof porVariante[d.produtoId] === 'number' ? (porVariante[d.produtoId] as number) : 0;
    const delta = d.novo - atual;
    if (delta !== 0) {
      evento = escreverOperacaoDeEstoque(
        deps,
        t,
        {
          entidade: 'Movimento',
          id: deps.geradorDeId.novoId(),
          acao: 'definir',
          resumo: `Estoque definido manualmente para ${d.novo} (era ${atual})`,
        },
        [{ produtoId: d.produtoId, varianteId: d.produtoId, depositoId, delta, tipo: 'DEFINICAO', motivo: '' }],
      );
    }
    return sucesso(undefined);
  });
  if (resultado.ok && evento) deps.publicar(evento);
  return resultado;
}

/** Ajuste rápido (+/−): um incremento no depósito, em lote. */
export async function ajustarEstoqueV2(deps: DependenciasDoEstoqueV2, a: AjusteDeEstoque): Promise<Result<void>> {
  if (!Number.isInteger(a.delta)) return falha(erroApp('estoque.quantidadeInvalida', { detalhes: { delta: a.delta } }));
  const deposito = await depositoDaOperacao(deps, a.depositoId);
  if (!deposito.ok) return deposito;
  if (a.delta === 0) return sucesso(undefined);
  const envio = enviarOperacaoDeEstoque(
    deps,
    {
      entidade: 'Movimento',
      id: deps.geradorDeId.novoId(),
      acao: 'ajustar',
      resumo: `Ajuste rápido de estoque (${comSinal(a.delta)})`,
    },
    [
      {
        produtoId: a.produtoId,
        varianteId: a.produtoId,
        depositoId: deposito.valor,
        delta: a.delta,
        tipo: 'AJUSTE',
        motivo: '',
      },
    ],
  );
  return envio.ok ? envio.valor.noServidor : envio;
}

/**
 * Reposição em lote: ignora item sem produto e quantidade inválida ou zero, como hoje; uma operação por lote de até
 * `ITENS_POR_LOTE_DA_REPOSICAO_V2` (10) itens para caber no teto de `estoqueDelta` das regras v2 (F6-T06.b).
 */
export async function reporEstoqueV2(
  deps: DependenciasDoEstoqueV2,
  itens: readonly ItemDaReposicao[],
  depositoId: string | null,
): Promise<Result<void>> {
  const validos = itens.filter(
    (i) => i.produtoId && Number.isInteger(Number(i.quantidade)) && Number(i.quantidade) !== 0,
  );
  if (validos.length === 0) return sucesso(undefined);
  const deposito = await depositoDaOperacao(deps, depositoId);
  if (!deposito.ok) return deposito;
  const confirmacoes: Promise<Result<void>>[] = [];
  for (let inicio = 0; inicio < validos.length; inicio += ITENS_POR_LOTE_DA_REPOSICAO_V2) {
    const parte = validos.slice(inicio, inicio + ITENS_POR_LOTE_DA_REPOSICAO_V2);
    const envio = enviarOperacaoDeEstoque(
      deps,
      {
        entidade: 'Reposicao',
        id: deps.geradorDeId.novoId(),
        acao: 'repor',
        resumo: `Reposição em lote: ${parte.length} produto(s)`,
      },
      parte.map((item) => ({
        produtoId: item.produtoId,
        varianteId: item.produtoId,
        depositoId: deposito.valor,
        delta: Number(item.quantidade),
        tipo: 'REPOSICAO',
        motivo: '',
      })),
    );
    if (!envio.ok) return envio;
    confirmacoes.push(envio.valor.noServidor);
  }
  for (const resultado of await Promise.all(confirmacoes)) if (!resultado.ok) return resultado;
  return sucesso(undefined);
}
