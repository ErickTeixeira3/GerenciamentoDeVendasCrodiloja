// Contrato dos esquemas v2 nos testes (F6-T01): todo esquema de coleção aceita o documento neutro (os valores neutros
// do §5.1, como um documento novo ou migrado) e recusa campo a mais, tipo errado e `schemaVersao` desconhecida.
import { expect } from 'vitest';

import type { EsquemaDaColecao } from '@plataforma/registros/colecoes';

/** Um instante gravado, como o `Timestamp` do Firestore chega serializado. */
export const INSTANTE_NEUTRO = { seconds: 1_765_000_000, nanoseconds: 0 };

/** Metadados neutros de uma entidade editável recém-criada (plano §5.1). */
export const METADADOS_NEUTROS = {
  criadoEm: INSTANTE_NEUTRO,
  criadoPorUid: 'uid-1',
  atualizadoEm: INSTANTE_NEUTRO,
  atualizadoPorUid: 'uid-1',
  versao: 1,
  schemaVersao: 2,
  excluido: false,
  excluidoEm: null,
  excluidoPorUid: null,
} as const;

/** Campos neutros de um registro só de criação. */
export const REGISTRO_NEUTRO = { uid: 'uid-1', em: INSTANTE_NEUTRO, schemaVersao: 2 } as const;

/** Campos neutros de um contador. */
export const CONTADOR_NEUTRO = {
  atualizadoEm: INSTANTE_NEUTRO,
  ultimaOperacao: 'Venda-v1-1',
  schemaVersao: 2,
} as const;

type Documento = Readonly<Record<string, unknown>>;

/**
 * Confere o contrato: aceita `neutro`; recusa um campo a mais, a `schemaVersao` 99 e cada alteração de `tipoErrado`
 * (campo → valor de outro tipo).
 */
export function conferirContratoDoEsquema(
  esquema: EsquemaDaColecao,
  neutro: Documento,
  tipoErrado: Readonly<Record<string, unknown>>,
): void {
  const aceito = esquema.safeParse(neutro);
  expect(aceito.success, `documento neutro recusado: ${JSON.stringify((aceito as { error?: unknown }).error)}`).toBe(
    true,
  );
  expect(esquema.safeParse({ ...neutro, campoQueNaoExiste: 1 }).success, 'aceitou campo a mais').toBe(false);
  expect(esquema.safeParse({ ...neutro, schemaVersao: 99 }).success, 'aceitou schemaVersao desconhecida').toBe(false);
  for (const [campo, valor] of Object.entries(tipoErrado)) {
    expect(
      esquema.safeParse({ ...neutro, [campo]: valor }).success,
      `aceitou ${campo} = ${JSON.stringify(valor)}`,
    ).toBe(false);
  }
}

const bytes = (texto: string) => new TextEncoder().encode(texto).length;

/**
 * Tamanho de um documento no Firestore, pelas regras de armazenamento: texto = bytes UTF-8 + 1; número e instante = 8;
 * booleano e nulo = 1; mapa = soma de (nome + 1 + valor); lista = soma dos valores; documento = nome + campos + 32.
 * Base da invariante 10 (nenhum documento passa de 900 KB; o limite é 1 MiB).
 */
export function tamanhoNoFirestore(caminho: string, documento: Documento): number {
  const valor = (v: unknown): number => {
    if (v === null || typeof v === 'boolean') return 1;
    if (typeof v === 'number') return 8;
    if (typeof v === 'string') return bytes(v) + 1;
    if (Array.isArray(v)) return v.reduce<number>((t, x) => t + valor(x), 0);
    if (typeof v === 'object' && 'seconds' in v && 'nanoseconds' in v) return 8;
    return Object.entries(v as Documento).reduce((t, [k, x]) => t + bytes(k) + 1 + valor(x), 0);
  };
  const nome = caminho.split('/').reduce((t, parte) => t + bytes(parte) + 1, 16);
  return nome + valor(documento) + 32;
}
