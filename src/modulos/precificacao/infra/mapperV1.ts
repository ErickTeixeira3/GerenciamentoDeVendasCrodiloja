// Mapper v1 da precificação (F3-T02; D-64): `RegrasPreco`. A leitura tolerante (`eventoId`, mapas em reais com
// `null`) é a `regraDeLegado` do domínio, que as telas antigas também usam até a F5-T08.
import * as z from 'zod/mini';

import { lerV1, MAPA_V1 } from '@plataforma/infra/v1';
import { regraDeLegado } from '../dominio/legado';
import type { RegraDePreco } from '../dominio/regra';

export const ESQUEMA_REGRA_V1 = z.looseObject({
  precosPorProduto: MAPA_V1,
  precosPorColecao: MAPA_V1,
  precosPorCategoria: MAPA_V1,
});

export function regraDeV1(id: string, dados: unknown): RegraDePreco {
  return regraDeLegado({ ...lerV1(ESQUEMA_REGRA_V1, dados), id });
}
