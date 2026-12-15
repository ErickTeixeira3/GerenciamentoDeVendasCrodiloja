// Coleções do módulo vendas (F3-T03; D-72; AGENTS.md §2.13): as declarações e as chaves que os repositórios usam.
// É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

export const COLECAO_DE_VENDAS = declararColecao('loja', 'Vendas', { dono: 'vendas' });
export const VENDAS = chaveDaColecao(COLECAO_DE_VENDAS);

// Modelo v2 (F6-T01.b): só existe no layout `empresas` (F6-T02). O custo das vendas antigas (D-13), só da migração.
export const COLECAO_DE_CUSTOS_DAS_VENDAS = declararColecao('loja', 'VendasCustos', { dono: 'vendas' });
export const CUSTOS_DAS_VENDAS = chaveDaColecao(COLECAO_DE_CUSTOS_DAS_VENDAS);
