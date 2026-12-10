// Mapper v1 das promoções (F3-T02; D-64): `Promocoes`. Os padrões do motor (alvo, modo, desconto, origens
// `['todas']`) ficam na `promocaoDeLegado` do domínio, que as telas antigas também usam até a F5-T08.
import * as z from 'zod/mini';

import { LISTA_V1, lerV1 } from '@plataforma/infra/v1';
import { promocaoDeLegado } from '../dominio/legado';
import type { Promocao } from '../dominio/promocao';

export const ESQUEMA_PROMOCAO_V1 = z.looseObject({ alvoIds: LISTA_V1, origemIds: LISTA_V1 });

export function promocaoDeV1(id: string, dados: unknown): Promocao {
  return promocaoDeLegado({ ...lerV1(ESQUEMA_PROMOCAO_V1, dados), id });
}

/** Ordem das promoções na tela de hoje: as ativas primeiro, depois por nome. */
export function compararPromocoesV1(a: { readonly ativo?: unknown; readonly nome?: unknown }, b: typeof a): number {
  const ativaA = a.ativo !== false ? 1 : 0;
  const ativaB = b.ativo !== false ? 1 : 0;
  if (ativaA !== ativaB) return ativaB - ativaA;
  return String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR', { sensitivity: 'base' });
}
