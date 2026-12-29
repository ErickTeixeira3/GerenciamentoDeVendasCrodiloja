// Esquemas v2 das coleções do estoque (F6-T01.b; D-33, D-43, D-61, D-74; plano §5.2; `03-modelo-dados-v2.md`).
// As declarações ficam em `../colecoes.ts`; o manifesto, em `../modulo.esquemas.ts`.
import * as z from 'zod/mini';

import {
  CENTAVOS_NAO_NEGATIVOS,
  contador,
  DIA,
  entidadeEditavel,
  enumAberto,
  ID,
  ID_OU_NULO,
  INSTANTE,
  INTEIRO,
  mapaPorId,
  NAO_NEGATIVO,
  NOME,
  registroDeCriacao,
  SCHEMA_VERSAO_V2,
  texto,
} from '@plataforma/infra/esquemas/base';
import type { Dados } from '@plataforma/aplicacao/unidadeDeTrabalho';
import { SCHEMA_VERSAO_DO_DEPOSITO } from '../colecoes';

/**
 * `Depositos`: o depósito padrão de cada loja fica em `Configuracoes/estoque`. Na `schemaVersao` 3 (F14-T06, E-27),
 * o `estoqueMinimo` opcional: o mínimo de cada variante neste depósito, na menor unidade (D-33), para o aviso de
 * reposição. Sem o campo, nenhuma variante tem mínimo.
 */
export const ESQUEMA_DO_DEPOSITO = entidadeEditavel(
  { nome: NOME, descricao: texto(500), lojaIds: z.array(ID), estoqueMinimo: z.optional(mapaPorId(NAO_NEGATIVO)) },
  { versoes: [SCHEMA_VERSAO_V2, SCHEMA_VERSAO_DO_DEPOSITO] },
);

/** Da `schemaVersao` 2 para a 3 (E-27): nada muda além da versão, porque o `estoqueMinimo` é opcional. */
export const depositoDaVersao2 = (dados: Dados): Dados => ({ ...dados, schemaVersao: SCHEMA_VERSAO_DO_DEPOSITO });

/** As conversões do depósito, para o manifesto (`../modulo.esquemas.ts`). */
export const CONVERSOES_DO_DEPOSITO = { [SCHEMA_VERSAO_V2]: depositoDaVersao2 } as const;

/**
 * `Estoques/{depositoId}` (D-43), contador: saldo inteiro na menor unidade (D-33) por variante e, nas variantes com
 * lote, por lote (D-61). Variante ausente vale 0; `lojaIds` é a cópia do depósito, lida pelas regras.
 */
export const ESQUEMA_DO_ESTOQUE = contador({
  porVariante: mapaPorId(INTEIRO),
  porLote: mapaPorId(mapaPorId(INTEIRO)),
  lojaIds: z.array(ID),
});

/** Os tipos de movimento fora de venda (registro de tipos do estoque). */
export const TIPOS_DE_MOVIMENTO_V2 = enumAberto([
  'AJUSTE',
  'DEFINICAO',
  'REPOSICAO',
  'TRANSFERENCIA_SAIDA',
  'TRANSFERENCIA_ENTRADA',
  'INVENTARIO',
  'MIGRACAO',
]);

/** `MovimentosEstoque`, registro só de criação: o efeito das vendas fica na venda e na auditoria dela. */
export const ESQUEMA_DO_MOVIMENTO = registroDeCriacao({
  produtoId: ID,
  varianteId: ID,
  depositoId: ID,
  loteId: ID_OU_NULO,
  lojaId: ID,
  delta: INTEIRO.check(z.refine((v) => v !== 0, 'delta zero')),
  tipo: TIPOS_DE_MOVIMENTO_V2,
  motivo: texto(500),
  /** A operação que gerou o movimento (a transferência, o inventário…), ou `null`. */
  refId: ID_OU_NULO,
  /** Relógio do aparelho. */
  registradoEm: INSTANTE,
});

/** `Lotes` (D-61): reservada até o recurso ser ligado. */
export const ESQUEMA_DO_LOTE = entidadeEditavel({
  produtoId: ID,
  varianteId: ID,
  codigo: texto(60),
  validade: z.nullable(DIA),
  fabricacao: z.nullable(DIA),
  fornecedorId: ID_OU_NULO,
  custoUnitarioCentavos: z.nullable(CENTAVOS_NAO_NEGATIVOS),
});

/** `Lojas/{l}/Configuracoes/estoque` (D-73): substitui o `padrao` espalhado pelos depósitos (A3, M14). */
export const ESQUEMA_DA_CONFIG_DO_ESTOQUE = entidadeEditavel({ depositoPadraoId: ID_OU_NULO });
