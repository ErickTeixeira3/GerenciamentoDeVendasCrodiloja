// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa.
import { DOCUMENTO_DAS_FORMAS } from './colecoes';
import { ESQUEMA_DA_VERSAO_DAS_FORMAS, ESQUEMA_DAS_FORMAS } from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DE_PAGAMENTOS = criarManifestoDeEsquemas([
  [DOCUMENTO_DAS_FORMAS, { esquema: ESQUEMA_DAS_FORMAS, esquemaDaVersao: ESQUEMA_DA_VERSAO_DAS_FORMAS }],
]);
