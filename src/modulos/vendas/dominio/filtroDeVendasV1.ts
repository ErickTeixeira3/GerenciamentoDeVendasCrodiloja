// O filtro da lista de vendas (F2-T08; VENHIS-*): origem, período, categorias e coleções. Quem filtra é o
// `filtrarVendasGravadas` (`historicoV2.ts`), só pelo que foi gravado na venda (D-13, F7-T06; M11). O filtro v1,
// que lia a categoria do produto atual, saiu na F13-T07, sem uso fora do próprio teste.
import { SEM_CATEGORIA, SEM_COLECAO, type ClassificacoesValidas } from '@modulos/catalogo/publico/dominio';

export { SEM_CATEGORIA, SEM_COLECAO };

/** Valor do seletor de origem para todas as origens. */
export const TODAS_AS_ORIGENS = 'ALL';

export interface FiltroDeVendasV1 {
  /** Id da origem ou `'ALL'`. */
  readonly origemId: string;
  /** Dias `aaaa-mm-dd`, inclusivos, no fuso do aparelho; vazio não limita. */
  readonly inicio: string;
  readonly fim: string;
  readonly categorias: readonly string[];
  readonly colecoes: readonly string[];
  readonly validos?: ClassificacoesValidas;
}
