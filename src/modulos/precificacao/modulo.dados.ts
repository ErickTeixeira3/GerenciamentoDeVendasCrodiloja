// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { COLECAO_DE_REGRAS } from './colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DA_PRECIFICACAO: ModuloDadosDef = {
  id: 'precificacao',
  dependeDe: ['catalogo', 'origens'],
  colecoes: [COLECAO_DE_REGRAS],
  acoes: {
    'regraPreco.editar': { grupo: 'loja.configurar' },
  },
};
