// Eventos de domínio (F3-T10; D-63, D-69; plano §4.4 e §4.8). Um evento diz o que aconteceu num agregado
// (`VendaRegistrada`, `EstoqueAjustado`…). O tipo e o resumo dele vão para a `Auditoria`, no mesmo lote da operação
// (outbox), de onde notificações, integrações e nota fiscal leem depois (E-02, E-20). Depois da gravação, o evento vai
// para os assinantes do app (`plataforma/eventos`). Cada módulo define os seus.

export interface EventoDeDominio<T extends string = string, D = unknown> {
  readonly tipo: T;
  /** Versão do formato de `dados`: um formato novo ganha versão nova, e a antiga continua valendo (§4.8). */
  readonly versao: number;
  /** Id do agregado onde o evento aconteceu (a venda, a operação de estoque…). */
  readonly agregadoId: string;
  readonly dados: D;
  /** O texto da auditoria (`Auditoria.resumo`). */
  readonly resumo: string;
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
  readonly resumo: (dados: D) => string;
  criar(agregadoId: string, dados: D): EventoDeDominio<T, D>;
}

export function definirEvento<T extends string, D>(definicao: {
  readonly tipo: T;
  readonly versao: number;
  readonly dono: string;
  readonly resumo: (dados: D) => string;
}): DefinicaoDeEvento<T, D> {
  return Object.freeze({
    ...definicao,
    criar: (agregadoId: string, dados: D): EventoDeDominio<T, D> =>
      Object.freeze({
        tipo: definicao.tipo,
        versao: definicao.versao,
        agregadoId,
        dados,
        resumo: definicao.resumo(dados),
      }),
  });
}
