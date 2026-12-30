// Coleções do módulo precificacao (F3-T03; D-72; AGENTS.md §2.13): as declarações e as chaves que os repositórios usam.
// É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

export const COLECAO_DE_REGRAS = declararColecao('loja', 'RegrasPreco', { dono: 'precificacao', versionada: true });
export const REGRAS_DE_PRECO = chaveDaColecao(COLECAO_DE_REGRAS);
