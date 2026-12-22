// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { COLECAO_DE_EDICOES, COLECAO_DE_ORIGENS } from './colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DAS_ORIGENS: ModuloDadosDef = {
  id: 'origens',
  dependeDe: ['estoque'],
  // Na raiz (v1), a coleção ainda se chama `Eventos`; vira `Origens`, com os mesmos ids, na M004 (D-34).
  colecoes: [COLECAO_DE_ORIGENS, COLECAO_DE_EDICOES],
  acoes: {
    'origem.editar': { grupo: 'loja.configurar' },
    // As edições são das origens (F12-T07, AF-23): a ação morava em `vendas`, de que `origens` não depende (D-72).
    'edicao.editar': { grupo: 'loja.configurar' },
  },
};
