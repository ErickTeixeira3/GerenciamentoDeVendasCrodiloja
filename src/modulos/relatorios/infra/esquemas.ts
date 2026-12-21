// Esquema v2 dos resumos do dia (F6-T01.b; D-68, D-74, M11; plano §5.2; `03-modelo-dados-v2.md`).
// A declaração fica em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import { CENTAVOS, contador, mapaPorId, NAO_NEGATIVO, SCHEMA_VERSAO_V2 } from '@plataforma/infra/esquemas/base';
import { SCHEMA_VERSAO_DO_RESUMO } from '../colecoes';

export { SCHEMA_VERSAO_DO_RESUMO };

/**
 * O "faturamento sem regra" (VENHIS-05), pela conta do histórico (`semRegra.ts` de vendas, F11-T06). Inteiro que pode
 * ficar negativo na transição: a edição ou o cancelamento de uma venda contada num resumo de `schemaVersao` 2 tira o
 * "sem regra" dela de um campo que não existia. Um contador derivado não barra a operação da venda; o
 * `audit:invariantes` acusa a diferença, e o `audit:recalcular` a corrige.
 */
const SEM_REGRA = z.optional(CENTAVOS);

/** Uma fatia do dia (por origem, edição, forma, categoria, coleção ou vendedor). */
export const FATIA_DO_RESUMO = z.strictObject({
  vendas: NAO_NEGATIVO,
  itensQtd: NAO_NEGATIVO,
  totalCentavos: NAO_NEGATIVO,
  subtotalTabelaCentavos: NAO_NEGATIVO,
  semRegraCentavos: SEM_REGRA,
});

/**
 * `Lojas/{l}/Resumos/{AAAA-MM-DD}` (D-68), contador: as vendas do dia no fuso da loja, por incremento nos lotes de
 * venda, edição e cancelamento. Sem custo, porque o vendedor grava. Nos mapas de categoria e de coleção entram só os
 * itens daquela categoria ou coleção (M11); os sem uma ou outra ficam em `semCategoria` e `semColecao`. Os mapas
 * `por*` podem faltar (vazios): o contribuidor do lote (F6-T10.b) só incrementa as chaves que mudam, sem ler, e nunca
 * envia um mapa vazio (por `merge`, ele apagaria as chaves existentes).
 */
export const ESQUEMA_DO_RESUMO = contador(
  {
    vendas: NAO_NEGATIVO,
    canceladas: NAO_NEGATIVO,
    itensQtd: NAO_NEGATIVO,
    subtotalCentavos: NAO_NEGATIVO,
    /** Pelo preço de tabela, sem o desconto. */
    subtotalTabelaCentavos: NAO_NEGATIVO,
    semRegraCentavos: SEM_REGRA,
    descontoCentavos: NAO_NEGATIVO,
    totalCentavos: NAO_NEGATIVO,
    taxaCentavos: NAO_NEGATIVO,
    comissaoCentavos: NAO_NEGATIVO,
    porOrigem: z.optional(mapaPorId(FATIA_DO_RESUMO)),
    porEdicao: z.optional(mapaPorId(FATIA_DO_RESUMO)),
    porPagamento: z.optional(mapaPorId(FATIA_DO_RESUMO)),
    porCategoria: z.optional(mapaPorId(FATIA_DO_RESUMO)),
    porColecao: z.optional(mapaPorId(FATIA_DO_RESUMO)),
    porVendedor: z.optional(mapaPorId(FATIA_DO_RESUMO)),
    semCategoria: FATIA_DO_RESUMO,
    semColecao: FATIA_DO_RESUMO,
  },
  { versoes: [SCHEMA_VERSAO_V2, SCHEMA_VERSAO_DO_RESUMO] },
);
