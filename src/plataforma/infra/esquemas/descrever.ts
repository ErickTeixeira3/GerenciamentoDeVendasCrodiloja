// Descrição neutra dos esquemas v2 (F6-T06.b; D-72; plano §5.5 e ficha da F6): campos, tipos, obrigatórios, faixas e
// valores conhecidos, sem o Zod. O gerador de regras (`scripts/rules`) monta a estrutura das regras a partir dela, e o
// `audit:schema` pode usá-la para relatar. Toda forma de esquema que os blocos de `base.ts` usam tem descrição; uma
// forma nova falha aqui, para ninguém ganhar uma coleção sem regra de estrutura sem perceber.
import { ID, INSTANTE, valoresConhecidos } from './base';

/** Um valor primitivo de literal. */
type Literal = string | number | boolean | null;

export type Descricao =
  | {
      readonly tipo: 'texto';
      readonly min?: number;
      readonly max?: number;
      /** Expressão regular do esquema, como o JavaScript a escreve. */
      readonly regex?: string;
      /** Id de documento (`ehIdDeDocumento`). */
      readonly id?: true;
      /** Enum aberto: os valores que se pode gravar. */
      readonly valores?: readonly string[];
    }
  | { readonly tipo: 'inteiro'; readonly min?: number; readonly max?: number; readonly opaco?: true }
  | { readonly tipo: 'numero' }
  | { readonly tipo: 'booleano' }
  | { readonly tipo: 'nulo' }
  | { readonly tipo: 'instante' }
  | { readonly tipo: 'literal'; readonly valores: readonly Literal[] }
  | { readonly tipo: 'anulavel'; readonly de: Descricao }
  /** Campo que pode faltar no objeto (`z.optional`). */
  | { readonly tipo: 'opcional'; readonly de: Descricao }
  | { readonly tipo: 'lista'; readonly de: Descricao; readonly min?: number; readonly max?: number }
  | { readonly tipo: 'mapa'; readonly chave: Descricao; readonly valor: Descricao }
  | { readonly tipo: 'objeto'; readonly campos: Readonly<Record<string, Descricao>> }
  | { readonly tipo: 'uniao'; readonly opcoes: readonly Descricao[] }
  | { readonly tipo: 'qualquer' };

interface Verificacao {
  readonly check?: string;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly value?: number;
  readonly inclusive?: boolean;
  readonly format?: string;
  readonly pattern?: RegExp;
}

interface Definicao {
  readonly type: string;
  readonly format?: string;
  readonly checks?: readonly { readonly _zod: { readonly def: Verificacao } }[];
  readonly innerType?: unknown;
  readonly element?: unknown;
  readonly keyType?: unknown;
  readonly valueType?: unknown;
  readonly shape?: Readonly<Record<string, unknown>>;
  readonly catchall?: unknown;
  readonly options?: readonly unknown[];
  readonly values?: readonly Literal[];
}

const definicaoDe = (esquema: unknown): Definicao => {
  const interno = (esquema as { _zod?: { def?: Definicao } } | null)?._zod?.def;
  if (!interno) throw new Error('descreverEsquema: não é um esquema do zod');
  return interno;
};

const verificacoes = (def: Definicao): Verificacao[] => (def.checks ?? []).map((c) => c._zod.def);

/** Os limites de tamanho e de faixa (`min_length`, `max_length`, `greater_than`, `less_than`). */
function limites(def: Definicao, tamanho: boolean): { min?: number; max?: number; opaco?: true } {
  const saida: { min?: number; max?: number; opaco?: true } = {};
  for (const v of verificacoes(def)) {
    if (tamanho && v.check === 'min_length') saida.min = v.minimum as number;
    else if (tamanho && v.check === 'max_length') saida.max = v.maximum as number;
    else if (!tamanho && v.check === 'greater_than' && v.inclusive) saida.min = v.value as number;
    else if (!tamanho && v.check === 'less_than' && v.inclusive) saida.max = v.value as number;
    else if (!tamanho && v.check === 'custom') saida.opaco = true;
    else if (!(tamanho && v.check === 'string_format')) {
      throw new Error(`descreverEsquema: verificação sem descrição (${v.check ?? '?'})`);
    }
  }
  return saida;
}

/** Descreve um esquema dos blocos de `base.ts` (zod/mini) sem expor o Zod a quem lê. */
export function descreverEsquema(esquema: unknown): Descricao {
  if (esquema === ID) return { tipo: 'texto', id: true, max: 1500 };
  if (esquema === INSTANTE) return { tipo: 'instante' };
  const def = definicaoDe(esquema);
  switch (def.type) {
    case 'string': {
      const valores = valoresConhecidos(esquema as object);
      if (valores) return { tipo: 'texto', min: 1, valores };
      const regex = verificacoes(def).find((v) => v.check === 'string_format' && v.format === 'regex')?.pattern;
      return { tipo: 'texto', ...limites(def, true), ...(regex ? { regex: regex.source } : {}) };
    }
    case 'number':
      return def.format === 'safeint' ? { tipo: 'inteiro', ...limites(def, false) } : { tipo: 'numero' };
    case 'boolean':
      return { tipo: 'booleano' };
    case 'null':
      return { tipo: 'nulo' };
    case 'unknown':
      return { tipo: 'qualquer' };
    case 'literal':
      return { tipo: 'literal', valores: def.values ?? [] };
    case 'nullable':
      return { tipo: 'anulavel', de: descreverEsquema(def.innerType) };
    case 'optional':
      return { tipo: 'opcional', de: descreverEsquema(def.innerType) };
    case 'array':
      return { tipo: 'lista', de: descreverEsquema(def.element), ...limites(def, true) };
    case 'record':
      return { tipo: 'mapa', chave: descreverEsquema(def.keyType), valor: descreverEsquema(def.valueType) };
    case 'union':
      return { tipo: 'uniao', opcoes: (def.options ?? []).map(descreverEsquema) };
    case 'object': {
      if (!def.catchall || definicaoDe(def.catchall).type !== 'never') {
        throw new Error('descreverEsquema: objeto que não é estrito');
      }
      const campos = Object.fromEntries(Object.entries(def.shape ?? {}).map(([k, v]) => [k, descreverEsquema(v)]));
      return { tipo: 'objeto', campos };
    }
    default:
      throw new Error(`descreverEsquema: tipo sem descrição (${def.type})`);
  }
}
