// Coleções do módulo pagamentos (F3-T03; D-72; AGENTS.md §2.13): as declarações e as chaves que os repositórios usam.
// É, com o modulo.dados.ts, o único lugar do módulo onde o nome de uma coleção aparece (check:caminhos).
import { chaveDaColecao, declararColecao } from '@plataforma/registros/colecoes';

export const DOCUMENTO_DAS_FORMAS = declararColecao('loja', 'Configuracoes', {
  dono: 'pagamentos',
  documento: 'formasPagamento',
  versionada: true,
});
export const FORMAS_DE_PAGAMENTO = chaveDaColecao(DOCUMENTO_DAS_FORMAS);
