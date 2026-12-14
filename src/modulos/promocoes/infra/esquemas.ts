// Esquemas v2 das promoções (F6-T01.b; D-75; plano §5.2; `03-modelo-dados-v2.md`).
// A declaração fica em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import {
  AJUSTE,
  entidadeEditavel,
  enumAberto,
  ID,
  NAO_NEGATIVO,
  NOME,
  POSITIVO,
  versaoDaEntidade,
} from '@plataforma/infra/esquemas/base';

const CAMPOS_DA_PROMOCAO = {
  nome: NOME,
  ativo: z.boolean(),
  /** Registro de tipos de promoção; hoje só por quantidade. */
  tipo: enumAberto(['quantidade']),
  tipoAlvo: enumAberto(['geral', 'categoria', 'colecao', 'produto']),
  alvoIds: z.array(ID),
  quantidadeMinima: POSITIVO,
  /** Registro de estratégias: por lote ou ao atingir a quantidade. */
  modoAplicacao: enumAberto(['lote', 'atingiu']),
  desconto: AJUSTE,
  /** `null` = todas (fim do sentinela `['todas']`). */
  escopo: z.strictObject({ lojaIds: z.nullable(z.array(ID)), origemIds: z.nullable(z.array(ID)) }),
  ordem: NAO_NEGATIVO,
};
/** `Promocoes`, da empresa e versionada (D-75). */
export const ESQUEMA_DA_PROMOCAO = entidadeEditavel(CAMPOS_DA_PROMOCAO);
export const ESQUEMA_DA_VERSAO_DA_PROMOCAO = versaoDaEntidade(CAMPOS_DA_PROMOCAO);
