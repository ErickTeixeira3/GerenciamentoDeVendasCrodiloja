// As listas no formato das telas de hoje (F13-T01; D-84, D-97; provisório até a F13-T07). Os módulos donos montam, das
// entidades da sessão, o que as telas ainda recebem, com as mesmas regras dos adaptadores que estavam na infra
// (`plataforma/infra/listasDeTela.ts`, que a `ui` não importa).
import type { ListaDeTelaV1, ObjetoDeTelaV1 } from './storeDeColecao';

/**
 * Só os ativos, com a lista completa (excluídos inclusive) na propriedade não enumerável `allWithDeleted`, para
 * resolver nomes históricos sem mudar a iteração normal da lista.
 */
export function listaDaTelaV1(completa: readonly ObjetoDeTelaV1[]): ListaDeTelaV1 {
  const ativos = completa.filter((item) => !item['excluido']);
  Object.defineProperty(ativos, 'allWithDeleted', { value: completa, enumerable: false });
  return ativos;
}

/** Ordem por nome em pt-BR, sem diferenciar maiúsculas e acentos. */
export const compararNomesDaTelaV1 = (a: ObjetoDeTelaV1, b: ObjetoDeTelaV1): number =>
  String(a['nome'] || '').localeCompare(String(b['nome'] || ''), 'pt-BR', { sensitivity: 'base' });
