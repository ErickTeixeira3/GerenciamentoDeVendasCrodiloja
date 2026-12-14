// Manifesto de esquemas do módulo (F6-T01.b; D-72, D-79): cada coleção declarada com o esquema de `infra/esquemas.ts`.
// Só scripts e testes importam este arquivo (dependency-cruiser); cada mapper importa só o esquema que usa.
import { COLECAO_DE_CUSTOS_DAS_VENDAS, COLECAO_DE_VENDAS } from './colecoes';
import { ESQUEMA_DA_VENDA, ESQUEMA_DO_CUSTO_DA_VENDA } from './infra/esquemas';
import { criarManifestoDeEsquemas } from '@plataforma/registros/colecoes';

export const ESQUEMAS_DE_VENDAS = criarManifestoDeEsquemas([
  [COLECAO_DE_VENDAS, { esquema: ESQUEMA_DA_VENDA }],
  [COLECAO_DE_CUSTOS_DAS_VENDAS, { esquema: ESQUEMA_DO_CUSTO_DA_VENDA }],
]);
