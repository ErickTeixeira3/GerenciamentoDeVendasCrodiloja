// Mapper v1 das origens (F3-T02; D-64): a coleção `Eventos` de hoje (na F6, `Origens`).
import * as z from 'zod/mini';

import { lerV1, nomeV1, TEXTO_V1, type DocumentoV1 } from '@plataforma/infra/v1';
import type { Origem } from '../dominio/origem';

export const ESQUEMA_ORIGEM_V1 = z.looseObject({
  nome: z.optional(z.unknown()),
  Nome: z.optional(z.unknown()),
  depositoId: TEXTO_V1,
  excluido: z.optional(z.unknown()),
});

export function origemDeV1(id: string, dados: unknown): Origem {
  const d = lerV1(ESQUEMA_ORIGEM_V1, dados);
  return { id, nome: nomeV1(d, 'Origem sem nome'), depositoId: d.depositoId || null, excluido: Boolean(d.excluido) };
}

/** `Eventos` como as telas antigas recebem hoje (`subscribeEvents`). */
export function origemParaTelaV1(id: string, dados: DocumentoV1): Record<string, unknown> & { readonly id: string } {
  return {
    id,
    ...dados,
    nome: dados['nome'] || dados['Nome'] || 'Origem sem nome',
    depositoId: dados['depositoId'] || null,
  };
}
