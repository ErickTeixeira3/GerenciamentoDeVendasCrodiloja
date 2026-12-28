// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts, testes e os formatos de leitura do app (`src/app/formatosDasColecoes.ts`, F14-T01, D-100) importam este
// arquivo (dependency-cruiser). Os resumos gravam a `schemaVersao` 3 e convertem a 2 na leitura.
import { COLECAO_DE_RESUMOS, SCHEMA_VERSAO_DO_RESUMO } from './colecoes';
import { CONVERSOES_DO_RESUMO, ESQUEMA_DO_RESUMO } from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DE_RELATORIOS = criarManifestoDeEsquemas([
  [
    COLECAO_DE_RESUMOS,
    { esquema: ESQUEMA_DO_RESUMO, versaoAtual: SCHEMA_VERSAO_DO_RESUMO, conversoes: CONVERSOES_DO_RESUMO },
  ],
]);
