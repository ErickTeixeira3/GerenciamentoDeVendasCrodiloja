// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa.
import {
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
} from './colecoes';
import {
  ESQUEMA_DA_CATEGORIA,
  ESQUEMA_DA_COLECAO,
  ESQUEMA_DA_FOTO,
  ESQUEMA_DA_VERSAO_DO_PRODUTO,
  ESQUEMA_DO_PRODUTO,
  ESQUEMA_DOS_CUSTOS,
} from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DO_CATALOGO = criarManifestoDeEsquemas([
  [COLECAO_DE_CATEGORIAS, { esquema: ESQUEMA_DA_CATEGORIA }],
  [COLECAO_DE_COLECOES, { esquema: ESQUEMA_DA_COLECAO }],
  [COLECAO_DE_PRODUTOS, { esquema: ESQUEMA_DO_PRODUTO, esquemaDaVersao: ESQUEMA_DA_VERSAO_DO_PRODUTO }],
  [COLECAO_DE_CUSTOS, { esquema: ESQUEMA_DOS_CUSTOS }],
  [COLECAO_DE_FOTOS, { esquema: ESQUEMA_DA_FOTO }],
]);
