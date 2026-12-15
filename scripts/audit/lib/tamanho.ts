// Tamanho de um documento no Firestore (plano §5.3, invariante 10). Movida de `tests/suporte/esquemas.ts` (R-0122) na
// F6-T04, para o `audit:invariantes` usar a mesma conta dos testes; o suporte dos testes a reexporta.
import { Referencia } from '../../migrations/lib/valores';

/** O limite do plano: 900 KB, com folga para o limite do Firestore (1 MiB). */
export const LIMITE_DO_DOCUMENTO = 900 * 1024;

const bytes = (texto: string) => new TextEncoder().encode(texto).length;
const tamanhoDoNome = (caminho: string) => caminho.split('/').reduce((t, parte) => t + bytes(parte) + 1, 16);

/**
 * Tamanho de um documento no Firestore, pelas regras de armazenamento: texto = bytes UTF-8 + 1; número e instante = 8;
 * booleano e nulo = 1; referência = o tamanho do nome; mapa = soma de (nome + 1 + valor); lista = soma dos valores;
 * documento = nome + campos + 32.
 */
export function tamanhoNoFirestore(caminho: string, documento: Readonly<Record<string, unknown>>): number {
  const valor = (v: unknown): number => {
    if (v === null || v === undefined || typeof v === 'boolean') return 1;
    if (typeof v === 'number') return 8;
    if (typeof v === 'string') return bytes(v) + 1;
    if (v instanceof Referencia) return tamanhoDoNome(v.caminho);
    if (Array.isArray(v)) return v.reduce<number>((t, x) => t + valor(x), 0);
    if (typeof v === 'object' && 'seconds' in v && 'nanoseconds' in v) return 8;
    return Object.entries(v as object).reduce((t, [k, x]) => t + bytes(k) + 1 + valor(x), 0);
  };
  return tamanhoDoNome(caminho) + valor(documento) + 32;
}
