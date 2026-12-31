// `audit:schema` (F6-T04; plano §5.3, invariante 8; DoD-02): cada documento v2 de um instantâneo passa no esquema Zod
// da sua coleção (os manifestos dos módulos, `scripts/modelo/manifestos.ts`), e nenhum passa de 900 KB (invariante 10).
// Os documentos da raiz (formato v1, antes da virada) ficam fora: são contados à parte. Desde a F15-T05.e (AF-72), uma
// coleção que nenhum módulo declara dentro de `Empresas/{empresaId}` é erro, e não "fora do modelo".
import { classificarCaminho, empresaDoCaminho } from '../../modelo/caminhosV2';
import { validarDocumentoV2 } from '../../modelo/validacao';
import type { Instantaneo } from './instantaneo';
import { LIMITE_DO_DOCUMENTO, tamanhoNoFirestore } from './tamanho';

export interface ResultadoDoEsquema {
  readonly conferidos: number;
  /** Documentos fora do modelo v2 (a raiz v1, antes da virada), por coleção. */
  readonly foraDoModelo: ReadonlyMap<string, number>;
  readonly erros: readonly string[];
}

const naEmpresa = (caminho: string, empresaId: string | undefined): boolean => {
  if (!empresaId) return true;
  const dona = empresaDoCaminho(caminho);
  return dona === null || dona === empresaId;
};

export function auditarEsquemas(instantaneo: Instantaneo, empresaId?: string): ResultadoDoEsquema {
  let conferidos = 0;
  const foraDoModelo = new Map<string, number>();
  const naoDeclaradas = new Map<string, number>();
  const erros: string[] = [];
  for (const [caminho, dados] of [...instantaneo].sort(([a], [b]) => a.localeCompare(b))) {
    if (!naEmpresa(caminho, empresaId)) continue;
    const classe = classificarCaminho(caminho);
    if (!classe) {
      const colecao = caminho.split('/').slice(0, -1).join('/');
      const onde = empresaDoCaminho(caminho) === null ? foraDoModelo : naoDeclaradas;
      onde.set(colecao, (onde.get(colecao) ?? 0) + 1);
      continue;
    }
    conferidos++;
    for (const p of validarDocumentoV2(caminho, dados)) erros.push(`${caminho}: ${p}`);
    const bytes = tamanhoNoFirestore(caminho, dados);
    if (bytes > LIMITE_DO_DOCUMENTO) erros.push(`${caminho}: ${bytes} bytes, acima de ${LIMITE_DO_DOCUMENTO}.`);
  }
  for (const [colecao, n] of naoDeclaradas)
    erros.push(`${colecao}: coleção que nenhum módulo declara (${n} documento(s)).`);
  return { conferidos, foraDoModelo, erros };
}
