// Coleções do módulo relatorios (F6-T01.b; D-68, D-72; AGENTS.md §2.13): o módulo nasce só com os dados, e as telas
// vêm na F7. É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

/** `Resumos/{AAAA-MM-DD}`: o contador do dia da loja (D-68), por incremento nos lotes de venda. */
export const COLECAO_DE_RESUMOS = declararColecao('loja', 'Resumos', { dono: 'relatorios' });
export const RESUMOS = chaveDaColecao(COLECAO_DE_RESUMOS);

/**
 * A versão do formato que o app grava nos resumos (D-64, plano §5 "Campo novo"): a 3 traz `semRegraCentavos` nos
 * totais e nas fatias (F11-T06, AF-07). A 2, sem ele, continua aceita até o recálculo (`audit:recalcular`), e o
 * leitor (`agregacaoResumos.ts`) a converte. Mora aqui, e não em `infra/esquemas.ts`, para quem grava não carregar
 * os esquemas (o zod) no pacote do app.
 */
export const SCHEMA_VERSAO_DO_RESUMO = 3;
