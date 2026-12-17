// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
// Na v1, o estoque fica dentro de `Produtos` (`estoque` e `estoquePorDeposito`); `Estoques`, `MovimentosEstoque` e
// `Configuracoes/estoque` entram com o modelo v2 (F6-T01).
import {
  COLECAO_DE_DEPOSITOS,
  COLECAO_DE_ESTOQUES,
  COLECAO_DE_LOTES,
  COLECAO_DE_MOVIMENTOS,
  CONFIGURACAO_DO_ESTOQUE,
  DEPOSITOS,
  DOCUMENTO_DO_ESTOQUE,
  ESTOQUES,
} from './colecoes';
import { EVENTOS_DO_ESTOQUE } from './dominio/eventos';
import type { Inicializador } from '@plataforma/registros/inicializadores';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

const INICIALIZADORES_DO_ESTOQUE: readonly Inicializador[] = [
  {
    modulo: 'estoque',
    escopo: 'empresa',
    criar: (ctx) => {
      const lojas = ctx.lojaId ? [ctx.lojaId] : [];
      return [
        {
          modulo: 'estoque',
          colecao: DEPOSITOS,
          id: 'principal',
          entidade: 'Deposito',
          contadorDoPlano: 'depositos',
          dados: { nome: 'Principal', descricao: '', lojaIds: lojas },
        },
        {
          modulo: 'estoque',
          colecao: ESTOQUES,
          id: 'principal',
          tipoDoc: 'contador',
          entidade: 'Deposito',
          dados: { porVariante: {}, porLote: {}, lojaIds: lojas },
        },
      ];
    },
  },
  {
    modulo: 'estoque',
    escopo: 'loja',
    criar: (ctx) => [
      {
        modulo: 'estoque',
        colecao: CONFIGURACAO_DO_ESTOQUE,
        id: ctx.lojaId ?? 'principal',
        entidade: 'ConfiguracaoEstoque',
        porDocumento: true,
        dados: { depositoPadraoId: ctx.primeiraLoja || ctx.lojaId === 'principal' ? 'principal' : null },
      },
    ],
  },
];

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
  inicializadores: INICIALIZADORES_DO_ESTOQUE,
};
