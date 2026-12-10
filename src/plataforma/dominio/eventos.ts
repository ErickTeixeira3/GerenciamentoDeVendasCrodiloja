// Eventos de domínio (F3-T10; D-63, D-69; plano §4.4 e §4.8). Um evento diz o que aconteceu num agregado
// (`VendaRegistrada`, `EstoqueAjustado`…) e é gravado no mesmo lote da operação. Até a F6, ele é gravado no formato
// de auditoria de hoje (`historicoLogs` do documento, pelo `auditoriaV1`); na F6, vai para a coleção `Auditoria`
// (outbox), de onde notificações, integrações e nota fiscal leem depois (E-02, E-20). Cada módulo define os seus.

/** Como o evento entra no histórico de hoje (o `buildLogEntry`: ação, detalhes e alterações). */
export interface AuditoriaV1 {
  readonly acao: string;
  readonly detalhes?: string;
  readonly alteracoes?: Readonly<Record<string, unknown>> | null;
}

export interface EventoDeDominio<T extends string = string, D = unknown> {
  readonly tipo: T;
  /** Versão do formato de `dados`: um formato novo ganha versão nova, e a antiga continua valendo (§4.8). */
  readonly versao: number;
  /** Id do agregado onde o evento aconteceu (a venda, o produto…). */
  readonly agregadoId: string;
  readonly dados: D;
  readonly auditoriaV1: AuditoriaV1;
}

/** O que os registros precisam de uma definição, qualquer que seja o formato dos dados. */
export interface IdentidadeDoEvento {
  readonly tipo: string;
  readonly versao: number;
  /** Módulo que define o evento. */
  readonly dono: string;
}

export interface DefinicaoDeEvento<T extends string = string, D = unknown> extends IdentidadeDoEvento {
  readonly tipo: T;
  readonly auditoriaV1: (dados: D) => AuditoriaV1;
  criar(agregadoId: string, dados: D): EventoDeDominio<T, D>;
}

export function definirEvento<T extends string, D>(definicao: {
  readonly tipo: T;
  readonly versao: number;
  readonly dono: string;
  readonly auditoriaV1: (dados: D) => AuditoriaV1;
}): DefinicaoDeEvento<T, D> {
  return Object.freeze({
    ...definicao,
    criar: (agregadoId: string, dados: D): EventoDeDominio<T, D> =>
      Object.freeze({
        tipo: definicao.tipo,
        versao: definicao.versao,
        agregadoId,
        dados,
        auditoriaV1: definicao.auditoriaV1(dados),
      }),
  });
}
