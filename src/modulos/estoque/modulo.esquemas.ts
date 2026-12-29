// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa. Os
// depósitos leem até a `schemaVersao` 3 (F14-T06, E-27) e convertem a 2 na leitura.
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_LOTES,
  COLECAO_DE_MOVIMENTOS,
  DOCUMENTO_DO_ESTOQUE,
  SCHEMA_VERSAO_DO_DEPOSITO,
} from './colecoes';
import {
  CONVERSOES_DO_DEPOSITO,
  ESQUEMA_DA_CONFIG_DO_ESTOQUE,
  ESQUEMA_DO_DEPOSITO,
  ESQUEMA_DO_ESTOQUE,
  ESQUEMA_DO_LOTE,
  ESQUEMA_DO_MOVIMENTO,
} from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DO_ESTOQUE = criarManifestoDeEsquemas([
  [
    COLECAO_DE_DEPOSITOS,
    { esquema: ESQUEMA_DO_DEPOSITO, versaoAtual: SCHEMA_VERSAO_DO_DEPOSITO, conversoes: CONVERSOES_DO_DEPOSITO },
  ],
  [COLECAO_DE_ESTOQUES, { esquema: ESQUEMA_DO_ESTOQUE }],
  [COLECAO_DE_MOVIMENTOS, { esquema: ESQUEMA_DO_MOVIMENTO }],
  [COLECAO_DE_LOTES, { esquema: ESQUEMA_DO_LOTE }],
  [DOCUMENTO_DO_ESTOQUE, { esquema: ESQUEMA_DA_CONFIG_DO_ESTOQUE }],
]);
