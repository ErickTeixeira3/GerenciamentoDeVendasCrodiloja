// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { COLECAO_DE_PROMOCOES } from './colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DAS_PROMOCOES: ModuloDadosDef = {
  id: 'promocoes',
  dependeDe: ['catalogo', 'origens'],
  colecoes: [COLECAO_DE_PROMOCOES],
  acoes: {
    'promocao.editar': { grupo: 'catalogo.gerir' },
  },
};
