// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa.
import { COLECAO_DE_EDICOES, COLECAO_DE_ORIGENS } from './colecoes';
import { ESQUEMA_DA_EDICAO, ESQUEMA_DA_ORIGEM } from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DAS_ORIGENS = criarManifestoDeEsquemas([
  [COLECAO_DE_ORIGENS, { esquema: ESQUEMA_DA_ORIGEM }],
  [COLECAO_DE_EDICOES, { esquema: ESQUEMA_DA_EDICAO }],
]);
