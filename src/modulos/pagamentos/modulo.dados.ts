// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { declararColecao } from '@plataforma/registros/colecoes';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DE_PAGAMENTOS: ModuloDadosDef = {
  id: 'pagamentos',
  dependeDe: [],
  // `Configuracoes` é declarada por documento, cada um pelo seu dono (D-73).
  colecoes: [declararColecao('loja', 'Configuracoes', { dono: 'pagamentos', documento: 'formasPagamento' })],
};
