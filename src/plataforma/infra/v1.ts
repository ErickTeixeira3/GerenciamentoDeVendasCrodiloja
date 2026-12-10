// Formato de hoje (v1), comum aos mappers dos módulos (F3-T02; D-64; plano §4.4, Mapper / Anti-Corruption Layer).
// Toda a tolerância com o legado fica nos mappers: `Nome`/`nome`, referência ou texto, números gravados como texto,
// datas como `Timestamp`, `Date` ou texto. Os esquemas usam `zod/mini` (D-79: o Zod completo pesa no bundle).
import * as z from 'zod/mini';

export type DocumentoV1 = Readonly<Record<string, unknown>>;

/** Número como o app de hoje lê: número fica; o resto passa por `Number(v) || 0`. */
export const paraNumeroV1 = (valor: unknown): number => (typeof valor === 'number' ? valor : Number(valor) || 0);

/** Texto; ausente ou de outro tipo vira `''`. */
export const TEXTO_V1 = z.catch(z.string(), '');
export const NUMERO_V1 = z.pipe(z.optional(z.unknown()), z.transform(paraNumeroV1));
/** Mapa (`estoquePorDeposito`, preços por id); ausente ou de outro tipo vira `{}`. */
export const MAPA_V1 = z.catch(z.record(z.string(), z.unknown()), {});
export const LISTA_V1 = z.catch(z.array(z.unknown()), []);

/** Lê um documento com um esquema tolerante: o que não for objeto é lido como `{}`. */
export function lerV1<T extends z.ZodMiniType>(esquema: T, dados: unknown): z.infer<T> {
  const lido = esquema.safeParse(dados);
  return lido.success ? lido.data : esquema.parse({});
}

/** `nome`, senão `Nome`, senão o padrão (os `subscribe*` de hoje), sempre como texto. */
export const nomeV1 = (dados: DocumentoV1, padrao: string): string => {
  const valor = dados['nome'] || dados['Nome'] || padrao;
  return typeof valor === 'string' ? valor : String(valor);
};

/**
 * Referência como as telas de hoje leem: objeto com `id` preenchido (DocumentReference) dá o `id`; texto fica; o resto
 * vira `''`. O `id` volta como estava gravado.
 */
export function referenciaV1(valor: unknown): unknown {
  if (typeof valor === 'object' && valor !== null && 'id' in valor && valor.id) return valor.id;
  return typeof valor === 'string' ? valor : '';
}

/** A mesma referência, sempre como texto. */
export const idDeReferenciaV1 = (valor: unknown): string => String(referenciaV1(valor));

/** Data gravada como `Timestamp` do Firestore, `Date`, `{ seconds, nanoseconds }` ou texto ISO; senão `null`. */
export function dataV1(valor: unknown): Date | null {
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;
  if (typeof valor === 'string') return dataV1(new Date(valor));
  if (typeof valor !== 'object' || valor === null) return null;
  if ('toDate' in valor && typeof valor.toDate === 'function') return dataV1(valor.toDate());
  if ('seconds' in valor && typeof valor.seconds === 'number') {
    const nanos = 'nanoseconds' in valor && typeof valor.nanoseconds === 'number' ? valor.nanoseconds : 0;
    return new Date(valor.seconds * 1000 + Math.floor(nanos / 1e6));
  }
  return null;
}

/** Quem grava, como o `getAuditActor` de hoje: sem conta, `desconhecido` e `sistema`. */
export interface AutorV1 {
  readonly uid: string;
  readonly email: string;
}

export const autorV1 = (conta: { readonly uid?: string | null; readonly email?: string | null } | null): AutorV1 => ({
  uid: conta?.uid || 'desconhecido',
  email: conta?.email || 'sistema',
});

/** Entrada de `historicoLogs` no formato de hoje (`buildLogEntry`). `alteracoes` vazio não é gravado. */
export function entradaDeLogV1(
  acao: string,
  autor: AutorV1,
  em: Date,
  detalhes = '',
  alteracoes: Readonly<Record<string, unknown>> | null = null,
  appVersao?: string,
): Record<string, unknown> {
  const entrada: Record<string, unknown> = { acao, por: autor.email, uid: autor.uid, em: em.toISOString(), detalhes };
  if (alteracoes && Object.keys(alteracoes).length > 0) entrada['alteracoes'] = alteracoes;
  // F3-T07: a versão do app que gravou (campo novo; o buildLogEntry de hoje não tinha).
  if (appVersao) entrada['appVersao'] = appVersao;
  return entrada;
}

/**
 * Lista entregue às telas antigas: só os ativos, com a lista completa (excluídos inclusive) na propriedade não
 * enumerável `allWithDeleted`, para a lixeira (`attachDeletedMetadata` de hoje).
 */
export function listaComExcluidosV1<T extends DocumentoV1>(completa: readonly T[]): T[] {
  const ativos = completa.filter((item) => !item['excluido']);
  Object.defineProperty(ativos, 'allWithDeleted', { value: completa, enumerable: false });
  return ativos;
}

/** Ordem por nome das telas de hoje: `localeCompare` pt-BR, sem diferenciar maiúsculas e acentos. */
export const compararNomeV1 = (a: DocumentoV1, b: DocumentoV1): number =>
  String(a['nome'] || '').localeCompare(String(b['nome'] || ''), 'pt-BR', { sensitivity: 'base' });
