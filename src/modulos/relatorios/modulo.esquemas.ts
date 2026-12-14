// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa.
import { COLECAO_DE_RESUMOS } from './colecoes';
import { ESQUEMA_DO_RESUMO } from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DE_RELATORIOS = criarManifestoDeEsquemas([[COLECAO_DE_RESUMOS, { esquema: ESQUEMA_DO_RESUMO }]]);
