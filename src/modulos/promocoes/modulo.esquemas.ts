// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa.
import { COLECAO_DE_PROMOCOES } from './colecoes';
import { ESQUEMA_DA_PROMOCAO, ESQUEMA_DA_VERSAO_DA_PROMOCAO } from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DAS_PROMOCOES = criarManifestoDeEsquemas([
  [COLECAO_DE_PROMOCOES, { esquema: ESQUEMA_DA_PROMOCAO, esquemaDaVersao: ESQUEMA_DA_VERSAO_DA_PROMOCAO }],
]);
