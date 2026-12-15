// Validação de um documento v2 pelo esquema da coleção (F6-T04): o mesmo esquema do mapper, do `audit:schema` e do
// gerador de regras, escolhido pela chave da coleção do caminho. Nenhum esquema é reescrito aqui.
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

/** Problemas do documento (vazio = válido): coleção não declarada, sem esquema ou recusado pelo esquema. */
export function validarDocumentoV2(caminho: string, dados: unknown): string[] {
  const c = classificarCaminho(caminho);
  if (!c) return ['caminho fora das coleções declaradas'];
  const esquemas = TODOS_OS_ESQUEMAS[c.chave];
  if (!esquemas) return [`a coleção ${c.chave} não tem esquema (reservada?)`];
  const esquema = c.versao === null ? esquemas.esquema : esquemas.esquemaDaVersao;
  if (!esquema) return [`a coleção ${c.chave} não é versionada`];
  const r = esquema.safeParse(dados) as { success: boolean; error?: { issues?: readonly Problema[] } };
  return r.success ? [] : [descrever(r.error?.issues ?? [])];
}
