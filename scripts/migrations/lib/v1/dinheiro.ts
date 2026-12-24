// Valores de dinheiro gravados no formato v1 (F2-T01, F2-T10; F13-T07: saiu do `src/plataforma/dominio/dinheiroLegado.ts`,
// D-97, C). Só as migrações e os testes do formato v1 os leem; o app lê o formato v2, em centavos e bp.
import { bpDePercentual, centavosDeReais, type Ajuste } from '@plataforma/dominio/dinheiro';

/** Número gravado na v1 (às vezes texto) → número; inválido → 0. É o `Number(x) || 0` das telas e do service. */
export function numeroV1(valor: unknown): number {
  return Number(valor) || 0;
}

/** `{ tipo: 'pct' | 'val', valor }` da v1 → `Ajuste`. `pct` é percentual; qualquer outro tipo é valor em reais. */
export function ajusteDeLegado(tipo: unknown, valor: unknown): Ajuste {
  const n = numeroV1(valor);
  return tipo === 'pct'
    ? { modo: 'percentual', bp: bpDePercentual(n) }
    : { modo: 'valor', centavos: centavosDeReais(n) };
}
