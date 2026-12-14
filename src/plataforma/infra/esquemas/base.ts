// Blocos dos esquemas v2 (F6-T01.a; D-64, D-74, D-79; plano §5.1; `docs/refatoracao/03-modelo-dados-v2.md`). Um
// esquema por coleção descreve o documento GRAVADO: o mapper lê e grava por ele (F6-T02), o `audit:schema` o confere
// (F6-T04) e o gerador de regras o descreve (F6-T06.b). Objetos estritos (`strictObject`): campo a mais é recusado,
// como o `keys().hasOnly` das regras. `zod/mini` (D-79).
import * as z from 'zod/mini';

import { ehIdDeDocumento } from '../../dominio/ids';

/** A versão do formato dos documentos v2 (D-64). Cada coleção sobe a sua quando mudar. */
export const SCHEMA_VERSAO_V2 = 2;

export type EsquemaDeDocumento = z.ZodMiniType;

/** Id de documento (texto sem `/`, nem `.`/`..`, até 1.500 bytes). */
export const ID = z.string().check(z.refine((v) => ehIdDeDocumento(v), 'id de documento inválido'));
export const UID = ID;
export const ID_OU_NULO = z.nullable(ID);

/** Texto com tamanho máximo (padrão: 200 caracteres, o dos nomes). */
export const texto = (maximo = 200) => z.string().check(z.maxLength(maximo));
export const NOME = z.string().check(z.minLength(1), z.maxLength(200));

/** Inteiro seguro; `naoNegativo` para preços, quantidades em estoque de contadores e totais. */
export const INTEIRO = z.int();
export const NAO_NEGATIVO = z.int().check(z.gte(0));
export const POSITIVO = z.int().check(z.gte(1));
/** Dinheiro sempre em centavos inteiros (plano §5.1). */
export const CENTAVOS = z.int();
export const CENTAVOS_NAO_NEGATIVOS = NAO_NEGATIVO;
/** Percentual em pontos-base (1% = 100). */
export const BP = NAO_NEGATIVO;

/** Data de calendário `AAAA-MM-DD`, no fuso da loja (validade, período, chave do resumo). */
export const DIA = z.string().check(z.regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/));
/** Mês `AAAA-MM` (chave do uso do mês). */
export const MES = z.string().check(z.regex(/^\d{4}-(0[1-9]|1[0-2])$/));

/** Instante gravado: `Timestamp` do Firestore (cliente ou admin), `{ seconds, nanoseconds }` ou `Date` válida. */
export function ehInstante(valor: unknown): boolean {
  if (valor instanceof Date) return !Number.isNaN(valor.getTime());
  if (typeof valor !== 'object' || valor === null) return false;
  if ('toDate' in valor && typeof valor.toDate === 'function') return true;
  return (
    'seconds' in valor &&
    typeof valor.seconds === 'number' &&
    'nanoseconds' in valor &&
    typeof valor.nanoseconds === 'number'
  );
}
export const INSTANTE = z.custom<unknown>(ehInstante, 'instante inválido');
export const INSTANTE_OU_NULO = z.nullable(INSTANTE);

/** Ajuste configurável (plano §5.1): percentual em bp ou valor em centavos. */
export const AJUSTE = z.discriminatedUnion('modo', [
  z.strictObject({ modo: z.literal('percentual'), bp: BP }),
  z.strictObject({ modo: z.literal('valor'), centavos: CENTAVOS_NAO_NEGATIVOS }),
]);
export const AJUSTE_OU_NULO = z.nullable(AJUSTE);

const VALORES_DOS_ENUMS = new WeakMap<object, readonly string[]>();

/**
 * Enum aberto (D-64): a leitura aceita qualquer texto (um valor desconhecido aparece como "desconhecido", sem quebrar a
 * tela); os valores conhecidos ficam guardados para a documentação, o `audit:schema` e as regras, que só aceitam
 * gravar um deles (`valoresConhecidos`).
 */
export function enumAberto<const T extends readonly [string, ...string[]]>(valores: T): z.ZodMiniString {
  const esquema = z.string().check(z.minLength(1));
  VALORES_DOS_ENUMS.set(esquema, valores);
  return esquema;
}

/** Os valores conhecidos de um `enumAberto`; `null` se o esquema não for um. */
export const valoresConhecidos = (esquema: object): readonly string[] | null => VALORES_DOS_ENUMS.get(esquema) ?? null;

/** Unidade de medida de um item (D-33): a quantidade é inteira na menor unidade (`casasDecimais` da variante). */
export const UNIDADE = enumAberto(['un', 'kg', 'g', 'l', 'ml', 'm', 'cm']);

/** `schemaVersao` aceita na leitura: as versões conhecidas desta coleção (hoje, só a 2). */
const versaoDoEsquema = (versoes: readonly [number, ...number[]]) =>
  versoes.length === 1 ? z.literal(versoes[0]) : z.union(versoes.map((v) => z.literal(v)));

interface OpcoesDoEsquema {
  /** As `schemaVersao` que esta coleção conhece (padrão: `[2]`). */
  readonly versoes?: readonly [number, ...number[]];
}

/** Metadados de toda entidade editável (plano §5.1; D-74, tipo 1). */
export const metadados = (versoes: readonly [number, ...number[]] = [SCHEMA_VERSAO_V2]) => ({
  criadoEm: INSTANTE,
  criadoPorUid: UID,
  atualizadoEm: INSTANTE,
  atualizadoPorUid: UID,
  versao: POSITIVO,
  schemaVersao: versaoDoEsquema(versoes),
  excluido: z.boolean(),
  excluidoEm: INSTANTE_OU_NULO,
  excluidoPorUid: ID_OU_NULO,
});

type Campos = Readonly<Record<string, z.ZodMiniType>>;

/** Entidade editável (D-74, tipo 1): os metadados e os campos próprios; versão e auditoria a cada escrita. */
export const entidadeEditavel = <C extends Campos>(campos: C, opcoes: OpcoesDoEsquema = {}) =>
  z.strictObject({ ...metadados(opcoes.versoes), ...campos });

/**
 * Registro só de criação (D-74, tipo 2: movimentos, auditoria e erros): autor e horário do servidor, e nunca muda.
 * Também guarda a `schemaVersao`, para o formato poder evoluir (D-64).
 */
export const registroDeCriacao = <C extends Campos>(campos: C, opcoes: OpcoesDoEsquema = {}) =>
  z.strictObject({
    uid: UID,
    em: INSTANTE,
    schemaVersao: versaoDoEsquema(opcoes.versoes ?? [SCHEMA_VERSAO_V2]),
    ...campos,
  });

/**
 * Contador (D-74, tipo 3: `Estoques`, `Resumos` e `Uso`): só incremento, sem `versao` nem auditoria própria; guarda a
 * auditoria da operação que o mudou por último (`ultimaOperacao`, por exemplo `Venda-{vendaId}-1`).
 */
export const contador = <C extends Campos>(campos: C, opcoes: OpcoesDoEsquema = {}) =>
  z.strictObject({
    atualizadoEm: INSTANTE,
    ultimaOperacao: z.string().check(z.minLength(1), z.maxLength(1500)),
    schemaVersao: versaoDoEsquema(opcoes.versoes ?? [SCHEMA_VERSAO_V2]),
    ...campos,
  });

/** Mapa `{ id: valor }` (lojas, variantes, depósitos…), com chaves que são ids de documento. */
export const mapaPorId = <V extends z.ZodMiniType>(valor: V) => z.record(ID, valor);

/** Documento de `Versoes/{n}` de uma entidade versionada (D-75): a entidade naquela versão e quando passou a valer. */
export const versaoDaEntidade = <C extends Campos>(campos: C, opcoes: OpcoesDoEsquema = {}) =>
  z.strictObject({ ...metadados(opcoes.versoes), ...campos, vigenteDesde: INSTANTE });
