// Inicializadores de empresa e loja (F2-T14; D-73; plano §4.8). Cada módulo diz o que cria numa empresa ou numa loja
// nova; a plataforma só junta e roda, na ordem dos módulos. Os dados que cada um devolve são do próprio módulo (a
// gravação, com os caminhos e schemas, é da infra, a partir da F3/F6).
import { criarRegistro, type Registro } from './registro';

export type EscopoDeInicializacao = 'empresa' | 'loja';

export interface ContextoDeInicializacao {
  readonly empresaId: string;
  /** Presente no escopo `loja`. */
  readonly lojaId?: string;
}

/** Um documento a criar: o módulo dono, a coleção que ele declarou, o id e os dados. */
export interface DocumentoInicial {
  readonly modulo: string;
  readonly colecao: string;
  readonly id: string;
  readonly dados: Readonly<Record<string, unknown>>;
}

export interface Inicializador {
  readonly modulo: string;
  readonly escopo: EscopoDeInicializacao;
  criar(contexto: ContextoDeInicializacao): DocumentoInicial[];
}

export const criarInicializadores = (): Registro<Inicializador> =>
  criarRegistro<Inicializador>('plataforma.inicializadores');

/** Tudo o que uma empresa ou loja nova recebe, na ordem de registro. */
export function documentosIniciais(
  inicializadores: Registro<Inicializador>,
  escopo: EscopoDeInicializacao,
  contexto: ContextoDeInicializacao,
): DocumentoInicial[] {
  return inicializadores
    .entradas()
    .filter(([, i]) => i.escopo === escopo)
    .flatMap(([, i]) => i.criar(contexto));
}
