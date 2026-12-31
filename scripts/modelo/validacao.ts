// Validação de um documento v2 pelo esquema da coleção (F6-T04): o mesmo esquema do mapper, do `audit:schema` e do
// gerador de regras, escolhido pela chave da coleção do caminho. Nenhum esquema é reescrito aqui. Desde a F15-T05.e
// (AF-72), confere também os enums abertos (D-64): o app lê um valor desconhecido sem quebrar, mas só um valor
// conhecido pode estar gravado, como nas regras.
import { descreverEsquema, type Descricao } from '@plataforma/infra/esquemas/descrever';
import { classificarCaminho } from './caminhosV2';
import { TODOS_OS_ESQUEMAS } from './manifestos';

interface Problema {
  readonly path?: readonly PropertyKey[];
  readonly message?: string;
}

const descrever = (problemas: readonly Problema[]): string =>
  problemas
    .slice(0, 3)
    .map((p) => `${(p.path ?? []).map(String).join('.') || '(documento)'}: ${p.message ?? 'inválido'}`)
    .join('; ') + (problemas.length > 3 ? `; e mais ${problemas.length - 3}` : '');

const DESCRICOES = new WeakMap<object, Descricao>();
function descricaoDe(esquema: object): Descricao {
  const pronta = DESCRICOES.get(esquema) ?? descreverEsquema(esquema);
  DESCRICOES.set(esquema, pronta);
  return pronta;
}

const campos = (valor: unknown): [string, unknown][] =>
  typeof valor === 'object' && valor !== null ? Object.entries(valor) : [];

/** Os campos com um valor fora dos conhecidos de um enum aberto. O valor não aparece: só o lugar. */
function forasDoEnum(d: Descricao, valor: unknown, onde: string): string[] {
  if (valor === null || valor === undefined) return [];
  const dentro = (chave: string) => (onde ? `${onde}.${chave}` : chave);
  switch (d.tipo) {
    case 'texto':
      return d.valores && !d.valores.includes(String(valor)) ? [`${onde}: valor fora dos conhecidos`] : [];
    case 'anulavel':
    case 'opcional':
      return forasDoEnum(d.de, valor, onde);
    case 'lista':
    case 'mapa':
      return campos(valor).flatMap(([k, v]) => forasDoEnum(d.tipo === 'lista' ? d.de : d.valor, v, dentro(k)));
    case 'objeto':
      return campos(valor).flatMap(([k, v]) => (d.campos[k] ? forasDoEnum(d.campos[k], v, dentro(k)) : []));
    default:
      return [];
  }
}

/**
 * Problemas do documento (vazio = válido): coleção não declarada, sem esquema, recusado pelo esquema ou com um valor
 * desconhecido num enum.
 */
export function validarDocumentoV2(caminho: string, dados: unknown): string[] {
  const c = classificarCaminho(caminho);
  if (!c) return ['caminho fora das coleções declaradas'];
  const esquemas = TODOS_OS_ESQUEMAS[c.chave];
  if (!esquemas) return [`a coleção ${c.chave} não tem esquema (reservada?)`];
  const esquema = c.versao === null ? esquemas.esquema : esquemas.esquemaDaVersao;
  if (!esquema) return [`a coleção ${c.chave} não é versionada`];
  const r = esquema.safeParse(dados) as { success: boolean; error?: { issues?: readonly Problema[] } };
  return r.success ? forasDoEnum(descricaoDe(esquema), dados, '') : [descrever(r.error?.issues ?? [])];
}
