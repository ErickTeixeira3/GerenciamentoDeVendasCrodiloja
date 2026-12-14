// Parte de dados do módulo (F3-T08; D-72, D-73; plano §4.1 e §5.2). Só `app/` e `scripts/` importam este arquivo.
import { COLECAO_DE_CUSTOS_DAS_VENDAS, COLECAO_DE_VENDAS } from './colecoes';
import { EVENTOS_DE_VENDAS } from './dominio/eventos';
import type { ModuloDadosDef } from '@plataforma/registros/modulo';

export const DADOS_DE_VENDAS: ModuloDadosDef = {
  id: 'vendas',
  dependeDe: ['catalogo', 'estoque', 'precificacao', 'promocoes', 'pagamentos', 'origens'],
  colecoes: [COLECAO_DE_VENDAS, COLECAO_DE_CUSTOS_DAS_VENDAS],
  eventos: EVENTOS_DE_VENDAS,
  acoes: {
    'edicao.editar': { grupo: 'loja.configurar' },
    'venda.registrar': { grupo: 'pdv.vender' },
    'venda.descontoManual': { grupo: 'desconto.manual' },
    'venda.desligarDesconto': { grupo: 'desconto.manual' },
    'venda.verHistorico': { grupo: 'vendas.ver' },
    'venda.editar': { grupo: 'vendas.alterar' },
    'venda.cancelar': { grupo: 'vendas.alterar' },
  },
};
