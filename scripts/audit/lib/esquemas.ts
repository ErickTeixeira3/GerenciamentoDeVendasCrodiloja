// `audit:schema` (F6-T04; plano §5.3, invariante 8; DoD-02): cada documento v2 de um instantâneo passa no esquema Zod
// da sua coleção (os manifestos dos módulos, `scripts/modelo/manifestos.ts`), e nenhum passa de 900 KB (invariante 10).
// Os documentos da raiz (formato v1, antes da virada) ficam fora: são contados à parte.
import { classificarCaminho } from '../../modelo/caminhosV2';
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
  const c = classificarCaminho(caminho);
  return !c || c.empresaId === null || c.empresaId === empresaId;
};

export function auditarEsquemas(instantaneo: Instantaneo, empresaId?: string): ResultadoDoEsquema {
  let conferidos = 0;
  const foraDoModelo = new Map<string, number>();
  const erros: string[] = [];
  for (const [caminho, dados] of [...instantaneo].sort(([a], [b]) => a.localeCompare(b))) {
    if (!naEmpresa(caminho, empresaId)) continue;
    const classe = classificarCaminho(caminho);
    if (!classe) {
      const colecao = caminho.split('/').slice(0, -1).join('/');
      foraDoModelo.set(colecao, (foraDoModelo.get(colecao) ?? 0) + 1);
      continue;
    }
    conferidos++;
    for (const p of validarDocumentoV2(caminho, dados)) erros.push(`${caminho}: ${p}`);
    const bytes = tamanhoNoFirestore(caminho, dados);
    if (bytes > LIMITE_DO_DOCUMENTO) erros.push(`${caminho}: ${bytes} bytes, acima de ${LIMITE_DO_DOCUMENTO}.`);
  }
  return { conferidos, foraDoModelo, erros };
}
