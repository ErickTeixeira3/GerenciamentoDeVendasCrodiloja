// Filtro da lista de vendas como é hoje (F2-T08; VendasList:92-135; VENHIS-*; bug M11, documentado).
// A categoria e a coleção de cada linha vêm do produto **atual**, e só na falta dele da linha gravada (M11); a v2 usa
// só o que foi gravado na venda (D-13, F7-T06).
import { dataDoInstante, limitesDoDiaLocal } from '@plataforma/dominio/datas';
import {
  casaComFiltroV1,
  SEM_CATEGORIA,
  SEM_COLECAO,
  type ClassificacoesValidas,
} from '@modulos/catalogo/publico/dominio';

export { SEM_CATEGORIA, SEM_COLECAO };

/** Valor do seletor de origem para todas as origens. */
export const TODAS_AS_ORIGENS = 'ALL';

export interface VendaParaFiltroV1 {
  readonly origemId?: string | null;
  readonly eventoId?: string | null;
  readonly criadoEm?: unknown;
  readonly itens?: readonly {
    readonly produtoId?: string;
    readonly categoriaId?: string | null;
    readonly colecaoId?: string | null;
  }[];
}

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

export type ClassificacaoAtual = { readonly categoriaId?: string | null; readonly colecaoId?: string | null };

/** Venda sem data passa pelo filtro de período, como hoje. */
export function filtrarVendasV1<V extends VendaParaFiltroV1>(
  vendas: readonly V[],
  filtro: FiltroDeVendasV1,
  produtosAtuais: ReadonlyMap<string, ClassificacaoAtual>,
): V[] {
  const inicio = filtro.inicio ? limitesDoDiaLocal(filtro.inicio).inicio : null;
  const fim = filtro.fim ? limitesDoDiaLocal(filtro.fim).fim : null;
  return vendas.filter((v) => {
    if (filtro.origemId !== TODAS_AS_ORIGENS && v.origemId !== filtro.origemId && v.eventoId !== filtro.origemId) {
      return false;
    }
    const data = dataDoInstante(v.criadoEm);
    if (data && ((inicio && data < inicio) || (fim && data > fim))) return false;
    const itens = v.itens ?? [];
    const atual = (produtoId: string | undefined) => produtosAtuais.get(produtoId ?? '');
    if (
      filtro.categorias.length > 0 &&
      !itens.some((i) =>
        casaComFiltroV1(atual(i.produtoId)?.categoriaId || i.categoriaId || '', filtro.categorias, SEM_CATEGORIA),
      )
    ) {
      return false;
    }
    return (
      filtro.colecoes.length === 0 ||
      itens.some((i) =>
        casaComFiltroV1(atual(i.produtoId)?.colecaoId || i.colecaoId || '', filtro.colecoes, SEM_COLECAO),
      )
    );
  });
}
