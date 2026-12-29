// Manifesto de esquemas da plataforma (F6-T01.a; D-72, D-79): cada coleção declarada em `modulo.dados.ts` com os
// esquemas de `infra/esquemas/plataforma.ts`. Lido pelo `audit:schema` (F6-T04), pelo gerador de regras (F6-T06.b) e
// pelos testes; o app não importa este arquivo (dependency-cruiser), e cada mapper importa só o esquema que usa.
import {
  ESQUEMA_DA_AUDITORIA,
  ESQUEMA_DA_EMPRESA,
  ESQUEMA_DA_LOJA,
  ESQUEMA_DA_MIGRACAO,
  ESQUEMA_DA_VERSAO_DO_PLANO,
  ESQUEMA_DO_CONVITE,
  ESQUEMA_DO_ERRO_DO_APP,
  ESQUEMA_DO_MEMBRO,
  ESQUEMA_DO_PLANO,
  ESQUEMA_DO_SISTEMA_APP,
  ESQUEMA_DO_USO_ATUAL,
  ESQUEMA_DO_USO_DO_MES,
  ESQUEMA_DO_USUARIO,
  ESQUEMA_DOS_ALERTAS,
  CONVERSOES_DOS_ALERTAS,
} from './infra/esquemas/plataforma';
import {
  COLECAO_DE_AUDITORIA,
  COLECAO_DE_CONVITES,
  COLECAO_DE_EMPRESAS,
  COLECAO_DE_ERROS,
  COLECAO_DE_LOJAS,
  COLECAO_DE_MEMBROS,
  COLECAO_DE_MIGRACOES,
  COLECAO_DE_PLANOS,
  COLECAO_DE_USUARIOS,
  COLECAO_DO_SISTEMA,
  COLECAO_DO_USO_ATUAL,
  COLECAO_DO_USO_DO_MES,
  COLECAO_DOS_ALERTAS,
  SCHEMA_VERSAO_DOS_ALERTAS,
} from './modulo.dados';
import { criarManifestoDeEsquemas } from './registros/colecoes';

export const ESQUEMAS_DA_PLATAFORMA = criarManifestoDeEsquemas([
  [COLECAO_DO_SISTEMA, { esquema: ESQUEMA_DO_SISTEMA_APP }],
  [COLECAO_DE_PLANOS, { esquema: ESQUEMA_DO_PLANO, esquemaDaVersao: ESQUEMA_DA_VERSAO_DO_PLANO }],
  [COLECAO_DE_USUARIOS, { esquema: ESQUEMA_DO_USUARIO }],
  [COLECAO_DE_ERROS, { esquema: ESQUEMA_DO_ERRO_DO_APP }],
  [COLECAO_DE_MIGRACOES, { esquema: ESQUEMA_DA_MIGRACAO }],
  [COLECAO_DE_EMPRESAS, { esquema: ESQUEMA_DA_EMPRESA }],
  [COLECAO_DE_LOJAS, { esquema: ESQUEMA_DA_LOJA }],
  [COLECAO_DE_MEMBROS, { esquema: ESQUEMA_DO_MEMBRO }],
  [COLECAO_DE_CONVITES, { esquema: ESQUEMA_DO_CONVITE }],
  [COLECAO_DO_USO_ATUAL, { esquema: ESQUEMA_DO_USO_ATUAL }],
  [COLECAO_DO_USO_DO_MES, { esquema: ESQUEMA_DO_USO_DO_MES }],
  [COLECAO_DE_AUDITORIA, { esquema: ESQUEMA_DA_AUDITORIA }],
  [
    COLECAO_DOS_ALERTAS,
    { esquema: ESQUEMA_DOS_ALERTAS, versaoAtual: SCHEMA_VERSAO_DOS_ALERTAS, conversoes: CONVERSOES_DOS_ALERTAS },
  ],
]);
