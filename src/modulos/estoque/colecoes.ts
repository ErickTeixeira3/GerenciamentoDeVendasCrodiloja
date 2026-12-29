// Coleções do módulo estoque (F3-T03; D-72; AGENTS.md §2.13): as declarações e as chaves que os repositórios usam.
// É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

export const COLECAO_DE_DEPOSITOS = declararColecao('empresa', 'Depositos', { dono: 'estoque' });
export const DEPOSITOS = chaveDaColecao(COLECAO_DE_DEPOSITOS);
/**
 * A `schemaVersao` dos depósitos que o app lê (F14-T06, E-27; D-64): a 3 traz o `estoqueMinimo`, opcional. O app
 * continua gravando a 2 até o estoque mínimo ser construído; as regras e a leitura aceitam a 3 antes (expand).
 */
export const SCHEMA_VERSAO_DO_DEPOSITO = 3;

// Modelo v2 (F6-T01.b): só existem no layout `empresas` (F6-T02).
/** Um contador por depósito (D-43): saldo por variante e por lote. */
export const COLECAO_DE_ESTOQUES = declararColecao('empresa', 'Estoques', { dono: 'estoque' });
/** Movimentos fora de venda (registro só de criação). */
export const COLECAO_DE_MOVIMENTOS = declararColecao('empresa', 'MovimentosEstoque', { dono: 'estoque' });
/** Reservada até o recurso de lotes ser ligado (D-61). */
export const COLECAO_DE_LOTES = declararColecao('empresa', 'Lotes', { dono: 'estoque' });
/** O depósito padrão de cada loja (A3, M14). */
export const DOCUMENTO_DO_ESTOQUE = declararColecao('loja', 'Configuracoes', { dono: 'estoque', documento: 'estoque' });

// Chaves do modelo v2 (F6-T02.c), para os repositórios v2.
export const ESTOQUES = chaveDaColecao(COLECAO_DE_ESTOQUES);
export const MOVIMENTOS_DE_ESTOQUE = chaveDaColecao(COLECAO_DE_MOVIMENTOS);
export const CONFIGURACAO_DO_ESTOQUE = chaveDaColecao(DOCUMENTO_DO_ESTOQUE);
