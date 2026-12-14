// Esquemas v2 da configuração das formas de pagamento (F6-T01.b; M5, REGRA-32, D-75; plano §5.2;
// `03-modelo-dados-v2.md`). A declaração fica em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import {
  BP,
  CENTAVOS_NAO_NEGATIVOS,
  entidadeEditavel,
  mapaPorId,
  versaoDaEntidade,
} from '@plataforma/infra/esquemas/base';

/** `{ ativo, ...Ajuste }`: a taxa ou o desconto de uma forma, ligado ou não. */
export const AJUSTE_ATIVAVEL = z.discriminatedUnion('modo', [
  z.strictObject({ ativo: z.boolean(), modo: z.literal('percentual'), bp: BP }),
  z.strictObject({ ativo: z.boolean(), modo: z.literal('valor'), centavos: CENTAVOS_NAO_NEGATIVOS }),
]);

const CAMPOS_DAS_FORMAS = {
  /** Pelo id da forma, do registro de pagamentos (`pix`, `dinheiro`, `debito`, `credito`). */
  metodos: mapaPorId(z.strictObject({ habilitado: z.boolean(), taxa: AJUSTE_ATIVAVEL, desconto: AJUSTE_ATIVAVEL })),
};
/** `Lojas/{l}/Configuracoes/formasPagamento`, versionada (D-75): fim do formato antigo misturado (M5). */
export const ESQUEMA_DAS_FORMAS = entidadeEditavel(CAMPOS_DAS_FORMAS);
export const ESQUEMA_DA_VERSAO_DAS_FORMAS = versaoDaEntidade(CAMPOS_DAS_FORMAS);
