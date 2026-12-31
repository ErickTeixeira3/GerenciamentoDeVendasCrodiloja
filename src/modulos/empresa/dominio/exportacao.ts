// Exportação de dados da empresa ou da loja em JSON e planilhas CSV (F8-T10; D-49, E-28).
// Lê exatamente as coleções declaradas pelos módulos, sem hardcodar nomes de coleção (D-73). O pacote traz também o
// documento da própria empresa (ou loja) e as versões das entidades versionadas (F15-T02.b, AF-36).
import { chaveDaColecao, type DeclaracaoDeColecao } from '@plataforma/registros/colecoes';

export type EscopoDaExportacao = 'empresa' | 'loja';

export interface DocumentoExportado {
  readonly id: string;
  readonly dados: Readonly<Record<string, unknown>>;
}

export interface ColecaoExportada {
  readonly chave: string;
  readonly lojaId: string | null;
  readonly documentos: readonly DocumentoExportado[];
}

export interface PacoteDeExportacao {
  readonly versao: 1;
  readonly exportadoEm: string;
  readonly escopo: EscopoDaExportacao;
  readonly empresaId: string;
  readonly lojaId: string | null;
  readonly colecoes: readonly ColecaoExportada[];
}

export interface PlanilhaCsv {
  readonly nomeArquivo: string;
  readonly csv: string;
  readonly linhas: number;
}

/** Seleciona as coleções não reservadas pertinentes ao escopo exportado. */
export function colecoesParaExportar(
  declaracoes: readonly DeclaracaoDeColecao[],
  escopo: EscopoDaExportacao,
): readonly DeclaracaoDeColecao[] {
  return declaracoes.filter((d) => {
    if (d.reservada || d.escopo === 'global') return false;
    return escopo === 'empresa' ? true : d.escopo === 'loja';
  });
}

/** As versões (D-75) de uma coleção versionada saem como uma coleção à parte, com o id `<id>/<versão>`. */
export const chaveDasVersoes = (chave: string): string => `${chave}/Versoes`;

function normalizarValor(valor: unknown): unknown {
  if (valor instanceof Date) return valor.toISOString();
  if (
    typeof valor === 'object' &&
    valor !== null &&
    'toDate' in valor &&
    typeof (valor as { toDate: unknown }).toDate === 'function'
  ) {
    return (valor as { toDate: () => Date }).toDate().toISOString();
  }
  if (Array.isArray(valor)) return valor.map(normalizarValor);
  if (typeof valor === 'object' && valor !== null) {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, normalizarValor(v)]));
  }
  return valor;
}

export function exportarParaJson(pacote: PacoteDeExportacao): string {
  return JSON.stringify(normalizarValor(pacote), null, 2);
}

/**
 * Escapa uma célula CSV (RFC 4180 com separador `;`). A proteção contra fórmulas vale para o texto, que alguém digitou: um
 * número negativo sai como número, e uma data, como o texto dela, sem aspas (F15-T05.f, AF-74).
 */
export function escaparCelulaCsv(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'number' || typeof valor === 'boolean') return String(valor);
  const simples = normalizarValor(valor);
  let texto = typeof simples === 'string' ? simples : JSON.stringify(simples);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  if (/[;"\r\n]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

export function gerarCsv(cabecalhos: readonly string[], linhas: readonly Readonly<Record<string, unknown>>[]): string {
  const topo = cabecalhos.map(escaparCelulaCsv).join(';');
  const corpo = linhas.map((l) => cabecalhos.map((c) => escaparCelulaCsv(l[c])).join(';'));
  return `\uFEFF${[topo, ...corpo].join('\r\n')}`;
}

export function gerarPlanilhasDoPacote(pacote: PacoteDeExportacao): readonly PlanilhaCsv[] {
  const saida: PlanilhaCsv[] = [];
  for (const col of pacote.colecoes) {
    if (col.documentos.length === 0) continue;
    const camposSet = new Set<string>(['id']);
    for (const doc of col.documentos) {
      for (const k of Object.keys(doc.dados)) camposSet.add(k);
    }
    const cabecalhos = [...camposSet];
    const linhas = col.documentos.map((doc) => ({ id: doc.id, ...doc.dados }));
    const sufixoLoja = col.lojaId ? `-${col.lojaId}` : '';
    const nomeLimpo = col.chave.replaceAll('/', '-').toLowerCase();
    saida.push({
      nomeArquivo: `${pacote.empresaId}${sufixoLoja}-${nomeLimpo}.csv`,
      csv: gerarCsv(cabecalhos, linhas),
      linhas: linhas.length,
    });
  }
  return saida;
}

export const chaveExportavel = (d: DeclaracaoDeColecao): string => chaveDaColecao(d);
