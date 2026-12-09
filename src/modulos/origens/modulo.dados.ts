// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { declararColecao } from '@plataforma/registros/colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DAS_ORIGENS: ModuloDadosDef = {
  id: 'origens',
  dependeDe: ['estoque'],
  // Na raiz (v1), a coleção ainda se chama `Eventos`; vira `Origens`, com os mesmos ids, na M004 (D-34).
  colecoes: [declararColecao('loja', 'Origens', { dono: 'origens', nomeNaRaiz: 'Eventos' })],
};
