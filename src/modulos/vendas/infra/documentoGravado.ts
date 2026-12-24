// Leitura tolerante do documento gravado da venda (F13-T06; AF-25): utilitários neutros que o mapper, a consulta do
// histórico, o repositório e os conversores das migrações (`scripts/migrations/lib/v1/`) usam. Antes ficavam nos
// conversores do formato da tela de hoje (`vendaParaTelaV1.ts` e `vendaDaTelaV1.ts`), que saíram do app.

type Documento = Readonly<Record<string, unknown>>;

/** O texto gravado; qualquer outro valor, `''`. */
export const textoGravado = (v: unknown): string => (typeof v === 'string' ? v : '');

/** A lista gravada; qualquer outro valor, `[]`. */
export const listaGravada = (v: unknown): Documento[] => (Array.isArray(v) ? (v as Documento[]) : []);

/** Instante gravado (`Timestamp`, `Date` ou `{ seconds }`) → `Date`; senão `null`. */
export function instanteGravado(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (typeof v !== 'object' || v === null) return null;
  if ('toDate' in v && typeof v.toDate === 'function') return (v as { toDate(): Date }).toDate();
  if ('seconds' in v && typeof v.seconds === 'number') return new Date(v.seconds * 1000);
  return null;
}

/** O primeiro texto não vazio, sem espaços nas pontas; vazio se não houver (`nome`, senão `Nome`…). */
export function primeiroTexto(...valores: unknown[]): string {
  for (const v of valores) if (typeof v === 'string' && v.trim()) return v.trim();
  return '';
}

/** Id gravado como texto (sem categoria ou coleção, a tela de antes gravava `''`); o resto, `null`. */
export const idDaTela = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
