// Exclusão de depósito retomável (F11-T07.a; AF-08, D-95, D-96). O depósito só sai no último lote, junto com a
// última operação de estoque, o depósito padrão novo, a devolução do uso e o que os outros módulos desligam dele (as
// origens, pelo ponto de extensão `participantesDaExclusaoDoDeposito`). As operações anteriores esvaziam o depósito em
// lotes auditados, cada um dentro do teto das regras; uma falha no meio deixa o depósito ativo, e repetir a exclusão
// lê o saldo que sobrou e termina o que faltou.
import type { Escritas } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { erroApp, falha, sucesso, type Result } from '@plataforma/dominio/erros';
import { criarRegistro, type Registro } from '@plataforma/registros/registro';
import type { EventoDeDominio } from '@plataforma/dominio/eventos';
import {
  enviarOperacaoDeEstoque,
  escreverOperacaoDeEstoque,
  type DependenciasDoEstoqueV2,
  type MovimentoPlanejado,
} from './estoqueV2';

/**
 * Entradas de `estoqueDelta` por operação da exclusão: o teto das regras (`TETO_DO_ESTOQUE_DELTA`, F11-T02), conferido
 * por teste. A transferência usa a metade (2 entradas por variante).
 */
export const ENTRADAS_POR_LOTE_DA_EXCLUSAO = 15;

/** O depósito padrão é o último depósito ativo da loja: a loja precisa de um depósito (D-96). */
export const ULTIMO_DEPOSITO = 'estoque.ultimoDeposito';

/** Quem guarda um vínculo com o depósito e o desfaz no último lote da exclusão (registrado pelo `app/`, D-73). */
export interface ParticipanteDaExclusaoDoDeposito {
  /** Lê o que precisar (do cache do aparelho) e devolve quem escreve, no último lote, o vínculo desfeito. */
  preparar(depositoId: string): Promise<(escritas: Escritas) => void>;
}

export type ParticipantesDaExclusaoDoDeposito = Registro<ParticipanteDaExclusaoDoDeposito>;

export const criarParticipantesDaExclusaoDoDeposito = (): ParticipantesDaExclusaoDoDeposito =>
  criarRegistro<ParticipanteDaExclusaoDoDeposito>('estoque.participantesDaExclusaoDoDeposito');

/** Uma operação de estoque da exclusão: uma auditoria `Reposicao-{id}-1` com os movimentos dela. */
export interface OperacaoDaExclusao {
  readonly acao: 'transferir' | 'ajustar';
  readonly resumo: string;
  readonly movimentos: readonly MovimentoPlanejado[];
}

const emPartes = <T>(itens: readonly T[], tamanho: number): T[][] => {
  const partes: T[][] = [];
  for (let inicio = 0; inicio < itens.length; inicio += tamanho) partes.push(itens.slice(inicio, inicio + tamanho));
  return partes;
};

/**
 * As operações que esvaziam o depósito: com `destinoId`, os saldos positivos vão para ele (até metade do teto por
 * operação) e os negativos são zerados; sem destino, todos são zerados (decisão 2a, R-0140).
 */
export function planejarEsvaziamento(
  depositoId: string,
  destinoId: string | null,
  saldos: Readonly<Record<string, unknown>>,
): OperacaoDaExclusao[] {
  const positivos: { varianteId: string; quantidade: number }[] = [];
  const ajustes: { varianteId: string; delta: number }[] = [];
  for (const [varianteId, bruto] of Object.entries(saldos)) {
    if (typeof bruto !== 'number' || !Number.isFinite(bruto)) continue;
    const quantidade = Math.round(bruto);
    if (quantidade === 0) continue;
    if (destinoId && quantidade > 0) positivos.push({ varianteId, quantidade });
    else ajustes.push({ varianteId, delta: -quantidade });
  }
  const transferencias = emPartes(positivos, Math.floor(ENTRADAS_POR_LOTE_DA_EXCLUSAO / 2)).map(
    (parte): OperacaoDaExclusao => ({
      acao: 'transferir',
      resumo: `Transferência entre depósitos: ${parte.length} produto(s)`,
      movimentos: parte.flatMap((item): MovimentoPlanejado[] => [
        {
          produtoId: item.varianteId,
          varianteId: item.varianteId,
          depositoId,
          delta: -item.quantidade,
          tipo: 'TRANSFERENCIA_SAIDA',
          motivo: 'Transferência ao excluir depósito',
        },
        {
          produtoId: item.varianteId,
          varianteId: item.varianteId,
          depositoId: destinoId as string,
          delta: item.quantidade,
          tipo: 'TRANSFERENCIA_ENTRADA',
          motivo: 'Transferência ao excluir depósito',
        },
      ]),
    }),
  );
  const zeramentos = emPartes(ajustes, ENTRADAS_POR_LOTE_DA_EXCLUSAO).map((parte): OperacaoDaExclusao => ({
    acao: 'ajustar',
    resumo: `Zeramento de estoque ao excluir depósito: ${parte.length} produto(s)`,
    movimentos: parte.map((item): MovimentoPlanejado => ({
      produtoId: item.varianteId,
      varianteId: item.varianteId,
      depositoId,
      delta: item.delta,
      tipo: 'AJUSTE',
      motivo: 'Exclusão de depósito',
    })),
  }));
  return [...transferencias, ...zeramentos];
}

export interface DepositoDaLoja {
  readonly id: string;
  readonly nome: string;
}

/**
 * O depósito padrão depois da exclusão (D-96): `undefined` se o excluído não é o padrão; o destino da transferência, se
 * houver; senão, o primeiro dos outros depósitos ativos da loja em ordem alfabética. Sem nenhum outro, a exclusão é
 * recusada (`ULTIMO_DEPOSITO`).
 */
export function novoPadraoAoExcluir(
  depositoId: string,
  padraoAtual: string | null,
  destinoId: string | null,
  outrosAtivos: readonly DepositoDaLoja[],
): Result<string | undefined> {
  if (padraoAtual !== depositoId) return sucesso(undefined);
  if (destinoId) return sucesso(destinoId);
  const [primeiro] = [...outrosAtivos].sort(
    (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }) || a.id.localeCompare(b.id),
  );
  return primeiro ? sucesso(primeiro.id) : falha(erroApp(ULTIMO_DEPOSITO, { detalhes: { depositoId } }));
}

const operacaoDeEstoque = (deps: DependenciasDoEstoqueV2, { acao, resumo }: OperacaoDaExclusao) => ({
  entidade: 'Reposicao' as const,
  id: deps.geradorDeId.novoId(),
  acao,
  resumo,
});

/** Escreve uma operação da exclusão (os movimentos, a auditoria e os incrementos); devolve o evento, a publicar depois. */
export const escreverOperacaoDaExclusao = (
  deps: DependenciasDoEstoqueV2,
  escritas: Escritas,
  operacao: OperacaoDaExclusao,
): EventoDeDominio => escreverOperacaoDeEstoque(deps, escritas, operacaoDeEstoque(deps, operacao), operacao.movimentos);

/**
 * Envia cada operação num lote próprio e espera a confirmação do servidor de todas. Se um envio falha, espera as que já
 * foram antes de devolver a falha: a nova tentativa lê o saldo que de fato ficou.
 */
export async function enviarOperacoesDaExclusao(
  deps: DependenciasDoEstoqueV2,
  operacoes: readonly OperacaoDaExclusao[],
): Promise<Result<void>> {
  const confirmacoes: Promise<Result<void>>[] = [];
  for (const operacao of operacoes) {
    const envio = enviarOperacaoDeEstoque(deps, operacaoDeEstoque(deps, operacao), operacao.movimentos);
    if (!envio.ok) {
      await Promise.all(confirmacoes);
      return envio;
    }
    confirmacoes.push(envio.valor.noServidor);
  }
  for (const resultado of await Promise.all(confirmacoes)) if (!resultado.ok) return resultado;
  return sucesso(undefined);
}
