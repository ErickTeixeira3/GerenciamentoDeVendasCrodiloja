// Fontes de alerta (F2-T14; D-61, D-63; plano §4.8; E-13 e E-27 preparadas). Uma fonte avalia um contexto e devolve
// alertas; ela só roda quando a configuração a liga (`Configuracoes/alertas.<fonte>`). Hoje nenhuma fonte existe nem
// está ligada: o aviso de validade (E-13) e o de estoque mínimo (E-27) entram registrando-se aqui.
import { criarRegistro, type ExigeRecurso, type Registro } from '@plataforma/registros/registro';

export type NivelDoAlerta = 'info' | 'atencao' | 'critico';

export interface Alerta {
  readonly fonte: string;
  readonly nivel: NivelDoAlerta;
  readonly mensagem: string;
  /** A entidade de que o alerta fala (produto, lote...), quando houver. */
  readonly entidadeId?: string;
}

export interface FonteDeAlerta<Contexto = unknown> extends ExigeRecurso {
  avaliar(contexto: Contexto): Omit<Alerta, 'fonte'>[];
}

export const criarFontesDeAlerta = <Contexto = unknown>(): Registro<FonteDeAlerta<Contexto>> =>
  criarRegistro<FonteDeAlerta<Contexto>>('plataforma.alertas');

/** Roda as fontes ligadas na configuração (e com o recurso do plano), na ordem de registro. */
export function avaliarAlertas<Contexto>(
  fontes: Registro<FonteDeAlerta<Contexto>>,
  ligadas: Readonly<Record<string, boolean | undefined>>,
  contexto: Contexto,
  temRecurso: (recurso: string) => boolean = () => true,
): Alerta[] {
  return fontes
    .entradas()
    .filter(([id, f]) => ligadas[id] === true && (f.requerRecurso === undefined || temRecurso(f.requerRecurso)))
    .flatMap(([id, f]) => f.avaliar(contexto).map((a) => ({ ...a, fonte: id })));
}
