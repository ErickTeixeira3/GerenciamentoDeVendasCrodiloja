// Parte de dados do módulo (F6-T01.b; D-68, D-72; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { COLECAO_DE_RESUMOS } from './colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DE_RELATORIOS: ModuloDadosDef = {
  id: 'relatorios',
  dependeDe: ['vendas', 'catalogo', 'estoque', 'origens'],
  colecoes: [COLECAO_DE_RESUMOS],
};
