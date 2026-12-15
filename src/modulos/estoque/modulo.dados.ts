// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
// Na v1, o estoque fica dentro de `Produtos` (`estoque` e `estoquePorDeposito`); `Estoques`, `MovimentosEstoque` e
// `Configuracoes/estoque` entram com o modelo v2 (F6-T01).
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_LOTES,
  COLECAO_DE_MOVIMENTOS,
  DOCUMENTO_DO_ESTOQUE,
} from './colecoes';
import { EVENTOS_DO_ESTOQUE } from './dominio/eventos';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DO_ESTOQUE: ModuloDadosDef = {
  id: 'estoque',
  dependeDe: ['catalogo'],
  colecoes: [COLECAO_DE_DEPOSITOS, COLECAO_DE_ESTOQUES, COLECAO_DE_MOVIMENTOS, COLECAO_DE_LOTES, DOCUMENTO_DO_ESTOQUE],
  eventos: EVENTOS_DO_ESTOQUE,
  acoes: {
    'deposito.editar': { grupo: 'catalogo.gerir' },
    'lote.editar': { grupo: 'catalogo.gerir' },
    'estoque.ajustar': { grupo: 'estoque.movimentar' },
    'estoque.definir': { grupo: 'estoque.movimentar' },
    'estoque.repor': { grupo: 'estoque.movimentar' },
    'estoque.transferir': { grupo: 'estoque.movimentar' },
    // O depósito padrão da loja (Configuracoes/estoque, F6-T06.b): quem configura a loja.
    'estoque.configurar': { grupo: 'loja.configurar' },
  },
};
