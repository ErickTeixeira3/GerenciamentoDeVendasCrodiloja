// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { declararColecao } from '@plataforma/registros/colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DAS_PROMOCOES: ModuloDadosDef = {
  id: 'promocoes',
  dependeDe: ['catalogo', 'origens'],
  colecoes: [declararColecao('empresa', 'Promocoes', { dono: 'promocoes' })],
};
