// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import {
  COLECAO_DE_CATEGORIAS,
  COLECAO_DE_COLECOES,
  COLECAO_DE_CUSTOS,
  COLECAO_DE_FOTOS,
  COLECAO_DE_PRODUTOS,
} from './colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DO_CATALOGO: ModuloDadosDef = {
  id: 'catalogo',
  dependeDe: [],
  colecoes: [COLECAO_DE_CATEGORIAS, COLECAO_DE_COLECOES, COLECAO_DE_PRODUTOS, COLECAO_DE_CUSTOS, COLECAO_DE_FOTOS],
  acoes: {
    'catalogo.editar': { grupo: 'catalogo.gerir' },
  },
};
