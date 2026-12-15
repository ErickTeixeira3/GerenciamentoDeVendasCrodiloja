// Valores do Firestore no formato da API REST (F6-T04): leitura para objetos simples e gravação de volta. Funções
// puras. Os instantes viram `Instante` (`{ seconds, nanoseconds }`, que os esquemas v2 aceitam como `INSTANTE`); as
// referências da raiz (v1) viram `Referencia`, que os mappers v1 leem pelo `id` e os esquemas v2 recusam.

/** Instante do Firestore, com precisão de microssegundos (o que o Firestore guarda). */
export class Instante {
  readonly seconds: number;
  readonly nanoseconds: number;
  constructor(seconds: number, nanoseconds: number) {
    this.seconds = seconds;
    this.nanoseconds = Math.floor(nanoseconds / 1000) * 1000;
  }
  /** `AAAA-MM-DDTHH:MM:SS.ffffffZ`: o mesmo texto para o mesmo instante, venha de onde vier. */
  iso(): string {
    const base = new Date(this.seconds * 1000).toISOString().slice(0, 19);
    return `${base}.${String(this.nanoseconds / 1000).padStart(6, '0')}Z`;
  }
  toDate(): Date {
    return new Date(this.seconds * 1000 + Math.floor(this.nanoseconds / 1e6));
  }
  /** Milissegundos desde 1970 (para ordenar e comparar). */
  ms(): number {
    return this.seconds * 1000 + this.nanoseconds / 1e6;
  }
}

/** Instante de um texto RFC 3339 (com até 9 casas) ou de uma `Date`. */
export function instante(valor: string | Date): Instante {
  if (valor instanceof Date) {
    const ms = valor.getTime();
    if (Number.isNaN(ms)) throw new Error('Data inválida.');
    const segundos = Math.floor(ms / 1000);
    return new Instante(segundos, (ms - segundos * 1000) * 1e6);
  }
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/.exec(valor);
  if (!m) throw new Error(`Instante inválido: ${valor}`);
  const segundos = Date.parse(`${m[1]}${m[3]}`) / 1000;
  if (Number.isNaN(segundos)) throw new Error(`Instante inválido: ${valor}`);
  return new Instante(segundos, Number((m[2] ?? '').padEnd(9, '0')));
}

/** Referência gravada no formato v1 (DocumentReference): o caminho e o id do documento. */
export class Referencia {
  readonly caminho: string;
  readonly id: string;
  constructor(nome: string) {
    const marca = '/documents/';
    const i = nome.indexOf(marca);
    this.caminho = i < 0 ? nome : nome.slice(i + marca.length);
    this.id = this.caminho.split('/').pop() ?? '';
  }
}

export type ValorRest = Readonly<Record<string, unknown>>;
export type CamposRest = Readonly<Record<string, ValorRest>>;
export type Simples = null | boolean | number | string | Instante | Referencia | Simples[] | { [k: string]: Simples };
export type Documento = { [k: string]: Simples };

/** Um valor REST → simples. */
export function decodificar(v: ValorRest | undefined): Simples {
  if (v === undefined || v === null) return null;
  if ('stringValue' in v) return String(v['stringValue']);
  if ('integerValue' in v) return Number(v['integerValue']);
  if ('doubleValue' in v) return Number(v['doubleValue']);
  if ('booleanValue' in v) return Boolean(v['booleanValue']);
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return instante(String(v['timestampValue']));
  if ('referenceValue' in v) return new Referencia(String(v['referenceValue']));
  if ('mapValue' in v) return decodificarCampos(((v['mapValue'] as ValorRest)['fields'] ?? {}) as CamposRest);
  if ('arrayValue' in v) return (((v['arrayValue'] as ValorRest)['values'] ?? []) as ValorRest[]).map(decodificar);
  throw new Error(`Valor do Firestore desconhecido: ${Object.keys(v).join(',')}`);
}

/** Os campos REST de um documento → objeto simples. */
export function decodificarCampos(campos: CamposRest | undefined): Documento {
  return Object.fromEntries(Object.entries(campos ?? {}).map(([k, v]) => [k, decodificar(v)]));
}

/** Um valor simples → REST. `undefined` é recusado: um documento v2 não tem campo ausente (03, §1.4). */
export function codificar(v: unknown, onde = 'valor'): ValorRest {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`${onde}: número não finito.`);
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (v instanceof Instante) return { timestampValue: v.iso() };
  if (v instanceof Referencia) throw new Error(`${onde}: referência não é gravada no formato v2.`);
  if (Array.isArray(v))
    return { arrayValue: v.length ? { values: v.map((x, i) => codificar(x, `${onde}[${i}]`)) } : {} };
  if (typeof v === 'object') {
    const campos = codificarCampos(v as Record<string, unknown>, onde);
    return { mapValue: Object.keys(campos).length ? { fields: campos } : {} };
  }
  throw new Error(`${onde}: tipo ${typeof v} não é gravado.`);
}

export function codificarCampos(doc: Readonly<Record<string, unknown>>, onde = 'documento'): CamposRest {
  return Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, codificar(v, `${onde}.${k}`)]));
}

/** Texto canônico de um valor simples (chaves em ordem, instante em ISO), para comparar documentos. */
export function canonico(v: unknown): string {
  if (v instanceof Instante) return `{"$instante":"${v.iso()}"}`;
  if (v instanceof Referencia) return `{"$ref":${JSON.stringify(v.caminho)}}`;
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
}

/** Os dois documentos têm os mesmos campos e valores (pelo valor, não pelo texto REST). */
export const mesmoDocumento = (a: unknown, b: unknown): boolean => canonico(a) === canonico(b);
