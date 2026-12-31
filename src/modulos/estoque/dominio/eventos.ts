// Eventos do estoque (D-69). `EstoqueAjustado` sai de cada operação de estoque fora de venda: definir, ajustar, repor,
// transferir, o acerto do formulário do produto e a exclusão de um depósito. O tipo vai para a `Auditoria` da operação,
// no mesmo lote, e o evento, para os assinantes, depois da gravação. A venda tem os próprios eventos.
import { definirEvento, type EventoDeDominio } from '@plataforma/dominio/eventos';

export interface MovimentoDoEvento {
  readonly produtoId: string;
  readonly varianteId: string;
  readonly depositoId: string;
  readonly delta: number;
  readonly tipo: string;
  readonly motivo: string;
}

/** O agregado é a operação (`Auditoria.entidadeId`). */
export interface EstoqueAjustadoV1 {
  /** `definir`, `ajustar`, `repor` ou `transferir`. */
  readonly acao: string;
  readonly resumo: string;
  readonly lojaId: string;
  readonly movimentos: readonly MovimentoDoEvento[];
}

export type EventoEstoqueAjustado = EventoDeDominio<'EstoqueAjustado', EstoqueAjustadoV1>;

export const ESTOQUE_AJUSTADO = definirEvento<'EstoqueAjustado', EstoqueAjustadoV1>({
  tipo: 'EstoqueAjustado',
  versao: 1,
  dono: 'estoque',
  resumo: (d) => d.resumo,
});

export const EVENTOS_DO_ESTOQUE = [ESTOQUE_AJUSTADO] as const;
