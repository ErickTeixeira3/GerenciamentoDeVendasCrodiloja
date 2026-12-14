// Esquemas v2 das regras de preço (F6-T01.b; M4, D-75; plano §5.2; `03-modelo-dados-v2.md`).
// A declaração fica em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import {
  AJUSTE_OU_NULO,
  CENTAVOS_NAO_NEGATIVOS,
  entidadeEditavel,
  mapaPorId,
  NOME,
  versaoDaEntidade,
} from '@plataforma/infra/esquemas/base';

const CAMPOS_DA_REGRA = {
  nome: NOME,
  ativo: z.boolean(),
  comissao: AJUSTE_OU_NULO,
  /** Desconto automático da origem. */
  descontoPadrao: AJUSTE_OU_NULO,
  precosPorCategoriaCentavos: mapaPorId(CENTAVOS_NAO_NEGATIVOS),
  precosPorColecaoCentavos: mapaPorId(CENTAVOS_NAO_NEGATIVOS),
  precosPorProdutoCentavos: mapaPorId(CENTAVOS_NAO_NEGATIVOS),
};
/** `RegrasPreco/{origemId}`, versionada (D-75): o id igual ao da origem garante uma regra por origem (M4). */
export const ESQUEMA_DA_REGRA = entidadeEditavel(CAMPOS_DA_REGRA);
export const ESQUEMA_DA_VERSAO_DA_REGRA = versaoDaEntidade(CAMPOS_DA_REGRA);
