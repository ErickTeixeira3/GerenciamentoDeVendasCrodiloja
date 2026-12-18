// M015 (F10-T01; plano §6.3; D-42, DoD-04): arquiva as coleções da raiz (v1) como somente leitura para o admin da
// plataforma. Nenhum documento da raiz é apagado ou alterado (remoção definitiva exige nova confirmação explícita).
// Registra na auditoria da empresa o inventário congelado da raiz no momento do arquivamento.
import { auditoriaDeOperacao, type Migracao } from '../lib/comuns';

export const COLECOES_ARQUIVO_RAIZ_V1 = [
  'Categorias',
  'Colecoes',
  'Configuracoes',
  'Depositos',
  'Eventos',
  'Produtos',
  'Promocoes',
  'RegrasPreco',
  'Vendas',
] as const;

export const M015: Migracao = {
  id: 'M015',
  descricao: 'Arquivo v1 na raiz: registra o congelamento somente leitura das coleções legadas (sem exclusão)',
  dependeDe: [
    'M001',
    'M002',
    'M003',
    'M004',
    'M005',
    'M006',
    'M007',
    'M008',
    'M009',
    'M010',
    'M011',
    'M012',
    'M013',
    'M014',
    'M016',
  ],
  gerar(ctx) {
    const porColecao: Record<string, number> = {};
    let total = 0;
    for (const colecao of COLECOES_ARQUIVO_RAIZ_V1) {
      const n = (ctx.raiz.colecoes.get(colecao) ?? []).length;
      porColecao[colecao] = n;
      total += n;
    }
    const detalhes = COLECOES_ARQUIVO_RAIZ_V1.map((c) => `${c}=${porColecao[c]}`).join(', ');
    const auditoria = auditoriaDeOperacao(ctx, {
      entidade: 'Migracao',
      entidadeId: 'M015',
      lojaId: null,
      versao: 1,
      acao: 'ARQUIVO_RAIZ',
      resumo: `Raiz v1 arquivada como somente leitura (apenas admin da plataforma): ${total} doc(s) (${detalhes}).`,
      em: ctx.raiz.lidaEm,
      alteracoes: porColecao,
    });
    return {
      documentos: [auditoria],
      avisos: [
        `M015 preserva todos os ${total} documento(s) da raiz v1 como arquivo somente leitura; remoção definitiva exige nova confirmação.`,
      ],
    };
  },
};
