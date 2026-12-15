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

/** A conta do tamanho (invariante 10) mora em `scripts/audit/lib/tamanho.ts` (F6-T04), com o `audit:invariantes`. */
export { tamanhoNoFirestore } from '../../scripts/audit/lib/tamanho';
