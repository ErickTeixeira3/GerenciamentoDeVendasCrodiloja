// Coleções do módulo relatorios (F6-T01.b; D-68, D-72; AGENTS.md §2.13): o módulo nasce só com os dados, e as telas
// vêm na F7. É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

/** `Resumos/{AAAA-MM-DD}`: o contador do dia da loja (D-68), por incremento nos lotes de venda. */
export const COLECAO_DE_RESUMOS = declararColecao('loja', 'Resumos', { dono: 'relatorios' });
export const RESUMOS = chaveDaColecao(COLECAO_DE_RESUMOS);
