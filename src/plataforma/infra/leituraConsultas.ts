// Auxiliares de consulta, ordenação e comparação para o `Leitor` (F9-T01, F9-T02; D-72).
import { documentId, limit, orderBy, startAfter, where, type QueryConstraint } from 'firebase/firestore';

import type { ErroApp } from '../dominio/erros';
import type { Dados } from '../aplicacao/unidadeDeTrabalho';

export interface DocumentoLido {
  readonly id: string;
  readonly dados: Dados;
}

export interface OrdemDaLeitura {
  readonly campo: string;
  readonly direcao: 'asc' | 'desc';
}

export interface FiltroDeLeitura {
  readonly campo: string;
  readonly op: '==' | '<=' | '>=' | '<' | '>' | 'array-contains' | 'array-contains-any' | 'in';
  readonly valor: unknown;
}

export interface OpcoesDeConsultaPaginada {
  readonly filtros: readonly FiltroDeLeitura[];
  readonly ordem?: OrdemDaLeitura | null;
  readonly limite: number;
  readonly cursor?: unknown | null;
}

export interface PaginaDeDocumentos {
  readonly documentos: readonly DocumentoLido[];
  readonly proximoCursor: unknown | null;
  readonly temMais: boolean;
}

/** O erro chega traduzido, com o original em `causa`. */
export type AoFalhar = (erro: ErroApp) => void;

export const campoOuIdFirestore = (campo: string) => (campo === '__name__' ? documentId() : campo);

/**
 * A página a partir de até `tamanho + 1` documentos em ordem: o que passa do tamanho só diz que há mais, e o cursor é
 * o último da página (o documento no Firestore, o `id` em memória).
 */
export function paginaDosDocumentos<D extends { readonly id: string }>(
  docs: readonly D[],
  tamanho: number,
  dados: (d: D) => Dados,
  cursor: (d: D) => unknown,
): PaginaDeDocumentos {
  const temMais = docs.length > tamanho;
  const pagina = temMais ? docs.slice(0, tamanho) : docs;
  const ultimo = pagina[pagina.length - 1];
  return {
    documentos: pagina.map((d) => ({ id: d.id, dados: dados(d) })),
    proximoCursor: temMais && ultimo ? cursor(ultimo) : null,
    temMais,
  };
}

export function montarRestricoesFirestore(
  filtros: readonly FiltroDeLeitura[],
  ordem?: OrdemDaLeitura | null,
  limite?: number,
  cursor?: unknown | null,
): QueryConstraint[] {
  const constraints: QueryConstraint[] = filtros.map((f) => where(campoOuIdFirestore(f.campo), f.op, f.valor));
  if (ordem) constraints.push(orderBy(campoOuIdFirestore(ordem.campo), ordem.direcao));
  if (cursor !== undefined && cursor !== null) constraints.push(startAfter(cursor));
  if (limite !== undefined) constraints.push(limit(limite));
  return constraints;
}

export function compararValores(a: unknown, b: unknown): number {
  const valor = (v: unknown) => normalizarComparavel(v);
  const [x, y] = [valor(a), valor(b)];
  if (x === y) return 0;
  if (x === undefined || x === null) return -1;
  if (y === undefined || y === null) return 1;
  return (x as number | string) < (y as number | string) ? -1 : 1;
}

export function normalizarComparavel(v: unknown): unknown {
  if (v instanceof Date) return v.getTime();
  if (v && typeof v === 'object' && 'toDate' in v && typeof v.toDate === 'function') {
    return (v as { toDate(): Date }).toDate().getTime();
  }
  if (v && typeof v === 'object' && 'seconds' in v && typeof v.seconds === 'number') {
    return v.seconds * 1000;
  }
  return v;
}

/** O valor do campo, também num caminho com pontos (`lojas.principal`), como no `where` do Firestore (F12-T07). */
function valorDoCampo(dados: Dados, campo: string): unknown {
  if (campo in dados) return dados[campo];
  return campo
    .split('.')
    .reduce<unknown>((v, parte) => (v && typeof v === 'object' ? (v as Dados)[parte] : undefined), dados);
}

/** O tipo do valor para o Firestore: a faixa (`<`, `<=`, `>`, `>=`) só compara valores do mesmo tipo. */
const tipoDoValor = (v: unknown): string =>
  typeof v === 'object' && normalizarComparavel(v) !== v ? 'data' : typeof v;

const FAIXA: ReadonlySet<string> = new Set(['<', '<=', '>', '>=']);

export function casaFiltroDocumento(doc: DocumentoLido, f: FiltroDeLeitura): boolean {
  const brutoA = f.campo === '__name__' ? doc.id : valorDoCampo(doc.dados, f.campo);
  const a = normalizarComparavel(brutoA);
  const b = normalizarComparavel(f.valor);
  if (f.op === '==') return a === b;
  if (f.op === 'array-contains') {
    return Array.isArray(brutoA) && brutoA.some((item) => normalizarComparavel(item) === b);
  }
  if (f.op === 'array-contains-any') {
    if (!Array.isArray(brutoA) || !Array.isArray(f.valor)) return false;
    return f.valor.some((alvo) => brutoA.some((item) => normalizarComparavel(item) === normalizarComparavel(alvo)));
  }
  if (f.op === 'in') {
    return Array.isArray(f.valor) && f.valor.some((alvo) => normalizarComparavel(alvo) === a);
  }
  if (a === undefined || a === null || b === undefined || b === null) return false;
  if (tipoDoValor(brutoA) !== tipoDoValor(f.valor)) return false;
  if (f.op === '<=') return (a as number | string) <= (b as number | string);
  if (f.op === '>=') return (a as number | string) >= (b as number | string);
  if (f.op === '<') return (a as number | string) < (b as number | string);
  return (a as number | string) > (b as number | string);
}

export function ordenarDocumentos(
  documentos: readonly DocumentoLido[],
  ordem: OrdemDaLeitura | null | undefined,
): DocumentoLido[] {
  if (!ordem) return [...documentos];
  const sinal = ordem.direcao === 'asc' ? 1 : -1;
  return [...documentos].sort((a, b) => {
    const va = ordem.campo === '__name__' ? a.id : a.dados[ordem.campo];
    const vb = ordem.campo === '__name__' ? b.id : b.dados[ordem.campo];
    return sinal * compararValores(va, vb);
  });
}

/**
 * A ordem de uma consulta do Firestore, para o leitor em memória (F15-T01, AF-35): a pedida e depois os campos das
 * faixas; quem não tem o campo fica de fora, e o empate sai pelo id, no mesmo sentido. A lista que sai do cache do
 * aparelho usa `ordenarDocumentos`, que não tira ninguém.
 */
export function ordenarComoConsulta(
  documentos: readonly DocumentoLido[],
  filtros: readonly FiltroDeLeitura[],
  ordem: OrdemDaLeitura | null | undefined,
): DocumentoLido[] {
  const faixas = filtros.filter((f) => FAIXA.has(f.op)).map((f) => f.campo);
  const campos = [...new Set([...(ordem ? [ordem.campo] : []), ...faixas])].filter((c) => c !== '__name__');
  const sinal = ordem?.direcao === 'desc' ? -1 : 1;
  const comparar = (a: DocumentoLido, b: DocumentoLido): number => {
    for (const campo of campos) {
      const diferenca = compararValores(valorDoCampo(a.dados, campo), valorDoCampo(b.dados, campo));
      if (diferenca !== 0) return diferenca;
    }
    return compararValores(a.id, b.id);
  };
  return documentos
    .filter((d) => campos.every((campo) => valorDoCampo(d.dados, campo) !== undefined))
    .sort((a, b) => sinal * comparar(a, b));
}
