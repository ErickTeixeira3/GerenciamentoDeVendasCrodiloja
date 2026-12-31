// Formato de leitura de uma coleção (F14-T01; AF-26, D-64, D-100; plano §4.4 e §5.1): o esquema do documento gravado,
// a `schemaVersao` que o app conhece e as conversões das versões antigas (upcasters). A leitura confere o documento
// antes do mapper: converte a versão antiga, valida com o esquema e diz o problema, sem lançar. O mapper continua
// tolerante (os padrões de hoje): um documento fora do formato é registrado (`ErrosApp`) e não derruba a tela.
import type { Dados } from '../../aplicacao/unidadeDeTrabalho';
import type { EsquemasDaColecao } from '../../registros/colecoes';
import { marcarDeVersaoNova } from '../documentoDeVersaoNova';
import { SCHEMA_VERSAO_V2 } from './base';

/** Converte um documento da versão `n` para a `n + 1` (D-64): campos novos com o valor padrão, nada removido. */
export type ConversaoDeVersao = (dados: Dados) => Dados;

export interface FormatoDeLeitura {
  /** A chave da coleção (`escopo/Nome`), para o registro do problema. */
  readonly colecao: string;
  readonly esquema: EsquemasDaColecao['esquema'];
  /** O esquema de `{id}/Versoes/{n}` (D-75), quando a entidade é versionada. */
  readonly esquemaDaVersao?: EsquemasDaColecao['esquema'];
  /** A `schemaVersao` que o app grava e lê (padrão: 2). */
  readonly versaoAtual: number;
  /** `n → n + 1`, para cada versão antiga que ainda pode estar gravada. */
  readonly conversoes: Readonly<Record<number, ConversaoDeVersao>>;
}

/** O formato de uma coleção a partir da entrada do manifesto de esquemas do dono. */
export function formatoDeLeitura(colecao: string, entrada: EsquemasDaColecao): FormatoDeLeitura {
  return {
    colecao,
    esquema: entrada.esquema,
    ...(entrada.esquemaDaVersao ? { esquemaDaVersao: entrada.esquemaDaVersao } : {}),
    versaoAtual: entrada.versaoAtual ?? SCHEMA_VERSAO_V2,
    conversoes: entrada.conversoes ?? {},
  };
}

export type LeituraNoFormato =
  | { readonly ok: true; readonly dados: Dados }
  /** `dados`: o documento depois das conversões possíveis, para o mapper tolerante. */
  | { readonly ok: false; readonly dados: Dados; readonly problema: string };

interface Problema {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/** O valor no caminho do problema (para reconhecer o carimbo do servidor ainda pendente). */
function valorNoCaminho(dados: unknown, caminho: readonly PropertyKey[]): unknown {
  let atual: unknown = dados;
  for (const parte of caminho) {
    if (typeof atual !== 'object' || atual === null) return undefined;
    atual = (atual as Record<PropertyKey, unknown>)[parte];
  }
  return atual;
}

/**
 * Um instante `null` é a hora do servidor de uma gravação ainda pendente no aparelho: o Firestore a entrega como `null`
 * até o servidor confirmar. No servidor, nunca é `null` (as regras exigem `request.time`).
 */
const ehCarimboPendente = (dados: Dados, p: Problema): boolean =>
  p.message === 'instante inválido' && valorNoCaminho(dados, p.path) === null;

const descrever = (p: Problema): string => `${p.path.map(String).join('.') || '(documento)'}: ${p.message}`;

export interface OpcoesDaLeitura {
  /** O documento é de `{id}/Versoes/{n}` (D-75): vale o `esquemaDaVersao`. */
  readonly daVersao?: boolean;
  /** `false`: só converte (o mesmo documento já foi validado). Padrão: valida. */
  readonly validar?: boolean;
}

/**
 * Confere um documento lido: converte a versão antiga pelas conversões, valida com o esquema (o da versão, com
 * `daVersao`) e devolve o problema, sem lançar. Versão maior que a conhecida, ou sem conversão, é problema; a maior também
 * deixa o documento só para leitura (`documentoDeVersaoNova.ts`).
 */
export function lerNoFormato(
  formato: FormatoDeLeitura,
  dados: Dados,
  { daVersao = false, validar = true }: OpcoesDaLeitura = {},
): LeituraNoFormato {
  let atual = dados;
  const versao = atual['schemaVersao'];
  if (typeof versao !== 'number' || !Number.isInteger(versao)) {
    return { ok: false, dados: atual, problema: 'schemaVersao ausente ou inválida' };
  }
  if (versao > formato.versaoAtual) {
    marcarDeVersaoNova(atual);
    return {
      ok: false,
      dados: atual,
      problema: `schemaVersao ${versao} desconhecida (o app conhece até a ${formato.versaoAtual})`,
    };
  }
  for (let v = versao; v < formato.versaoAtual; v += 1) {
    const converter = formato.conversoes[v];
    if (!converter) return { ok: false, dados: atual, problema: `sem conversão da schemaVersao ${v}` };
    atual = converter(atual);
  }
  if (!validar) return { ok: true, dados: atual };
  const esquema = daVersao && formato.esquemaDaVersao ? formato.esquemaDaVersao : formato.esquema;
  const r = esquema.safeParse(atual) as { success: boolean; error?: { issues?: readonly Problema[] } };
  if (r.success) return { ok: true, dados: atual };
  const problemas = (r.error?.issues ?? []).filter((p) => !ehCarimboPendente(atual, p));
  if (r.error?.issues && problemas.length === 0) return { ok: true, dados: atual };
  const texto = problemas.length ? problemas.slice(0, 3).map(descrever).join('; ') : 'fora do esquema';
  return { ok: false, dados: atual, problema: problemas.length > 3 ? `${texto}; …` : texto };
}
