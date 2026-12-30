// Coleções do módulo catalogo (F3-T03; D-72; AGENTS.md §2.13): as declarações e as chaves que os repositórios usam.
// É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

export const COLECAO_DE_CATEGORIAS = declararColecao('empresa', 'Categorias', { dono: 'catalogo' });
export const CATEGORIAS = chaveDaColecao(COLECAO_DE_CATEGORIAS);

export const COLECAO_DE_COLECOES = declararColecao('empresa', 'Colecoes', { dono: 'catalogo' });
export const COLECOES = chaveDaColecao(COLECAO_DE_COLECOES);

export const COLECAO_DE_PRODUTOS = declararColecao('empresa', 'Produtos', { dono: 'catalogo', versionada: true });
export const PRODUTOS = chaveDaColecao(COLECAO_DE_PRODUTOS);

// Modelo v2 (F6-T01.b): só existem no layout `empresas` (F6-T02).
/** Custo por variante, com histórico; leitura só de quem vê custo (D-29). */
export const COLECAO_DE_CUSTOS = declararColecao('empresa', 'ProdutosCustos', { dono: 'catalogo' });
/** A foto do produto, lida sob demanda (D-21). */
export const COLECAO_DE_FOTOS = declararColecao('empresa', 'FotosProdutos', { dono: 'catalogo' });

// Chaves do modelo v2 (F6-T02.c), para os repositórios v2.
export const CUSTOS_DOS_PRODUTOS = chaveDaColecao(COLECAO_DE_CUSTOS);
export const FOTOS_DOS_PRODUTOS = chaveDaColecao(COLECAO_DE_FOTOS);
