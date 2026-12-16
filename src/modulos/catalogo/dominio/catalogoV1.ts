// Agrupamentos e filtros do catálogo (F2-T08, F7-T09; PROD-*, EST-*, PDVCAT-*):
// semântica única de "sem categoria" / "sem coleção": ausência de id ou id órfão (que não está entre as
// classificações ativas) casa tanto nos agrupamentos (Produtos/Estoque/PDV "Outros") quanto nos filtros.
import { dataDoInstante, subtrairMeses } from '@plataforma/dominio/datas';
import { compararPorNome, ordenarPorNome } from '@plataforma/dominio/ordenacao';
import { contemTermoV1 } from '@plataforma/dominio/texto';

export const SEM_CATEGORIA = '__sem_categoria__';
export const SEM_COLECAO = '__sem_colecao__';

export interface ProdutoCatalogavel {
  readonly id: string;
  readonly nome?: string | null;
  readonly categoriaId?: string | null;
  readonly colecaoId?: string | null;
  readonly ativo?: boolean;
}

/** Categoria ou coleção. */
export interface Classificacao {
  readonly id: string;
  readonly nome?: string | null;
}

export type Eixo = 'categoria' | 'colecao';

const EIXOS = {
  categoria: { campo: 'categoriaId', sem: SEM_CATEGORIA, rotuloSem: 'Sem Categoria' },
  colecao: { campo: 'colecaoId', sem: SEM_COLECAO, rotuloSem: 'Geral / Sem Coleção' },
} as const;

export interface Subgrupo<P> {
  readonly id: string;
  readonly nome: string;
  readonly produtos: P[];
}

export interface Grupo<P> {
  readonly id: string;
  readonly nome: string;
  readonly total: number;
  readonly subgrupos: Subgrupo<P>[];
}

/**
 * Divide os produtos por um eixo, na ordem da lista de classificações, com o grupo "sem" por último. Grupo vazio não
 * aparece. Uma só implementação para os dois sentidos (hoje são dois ramos espelhados).
 */
function dividir<P extends ProdutoCatalogavel>(
  produtos: readonly P[],
  lista: readonly Classificacao[],
  eixo: Eixo,
): Subgrupo<P>[] {
  const { campo, sem, rotuloSem } = EIXOS[eixo];
  const ids = new Set(lista.map((c) => c.id));
  const semClassificacao = (p: P) => !p[campo] || !ids.has(p[campo]);
  const chaves = lista.map((c) => ({ id: c.id, nome: c.nome ?? '' }));
  if (produtos.some(semClassificacao)) chaves.push({ id: sem, nome: rotuloSem });
  return chaves.flatMap((c) => {
    const doGrupo = produtos.filter((p) => (c.id === sem ? semClassificacao(p) : p[campo] === c.id));
    return doGrupo.length > 0 ? [{ id: c.id, nome: c.nome, produtos: doGrupo }] : [];
  });
}

/** `groupProducts` da aba Produtos (estoque e reposição usam o mesmo). */
export function agruparProdutosV1<P extends ProdutoCatalogavel>(
  produtos: readonly P[],
  categorias: readonly Classificacao[],
  colecoes: readonly Classificacao[],
  por: Eixo = 'categoria',
): Grupo<P>[] {
  const [principal, secundaria, eixo2]: [readonly Classificacao[], readonly Classificacao[], Eixo] =
    por === 'categoria' ? [categorias, colecoes, 'colecao'] : [colecoes, categorias, 'categoria'];
  return dividir(produtos, principal, por).map((g) => ({
    id: g.id,
    nome: g.nome,
    total: g.produtos.length,
    subgrupos: dividir(g.produtos, secundaria, eixo2),
  }));
}

/**
 * Filtro de categoria ou coleção: vazio casa com tudo; a sentinela casa com ausência de id ou com id órfão (quando
 * `idsValidos` é informado).
 */
export function casaComFiltroV1(
  id: string | null | undefined,
  filtros: readonly string[],
  sentinela: string,
  idsValidos?: ReadonlySet<string>,
): boolean {
  return (
    filtros.length === 0 ||
    filtros.some((f) => (f === sentinela ? !id || (idsValidos !== undefined && !idsValidos.has(id)) : id === f))
  );
}

export interface ClassificacoesValidas {
  readonly categorias?: ReadonlySet<string>;
  readonly colecoes?: ReadonlySet<string>;
}

export interface FiltroDeProdutosV1 {
  readonly termo: string;
  readonly categorias: readonly string[];
  readonly colecoes: readonly string[];
}

const casaComFiltroDeProdutos = (p: ProdutoCatalogavel, f: FiltroDeProdutosV1, validos?: ClassificacoesValidas) =>
  contemTermoV1(p.nome ?? '', f.termo) &&
  casaComFiltroV1(p.categoriaId, f.categorias, SEM_CATEGORIA, validos?.categorias) &&
  casaComFiltroV1(p.colecaoId, f.colecoes, SEM_COLECAO, validos?.colecoes);

/** Filtro da aba Produtos e da reposição em lote: nome, categorias e coleções. */
export const filtrarProdutosV1 = <P extends ProdutoCatalogavel>(
  produtos: readonly P[],
  filtro: FiltroDeProdutosV1,
  validos?: ClassificacoesValidas,
): P[] => produtos.filter((p) => casaComFiltroDeProdutos(p, filtro, validos));

export type FiltroDeEstoque = 'ativos' | 'inativos' | 'com_estoque' | 'zerados' | 'negativos';

const NIVEIS: Readonly<Record<string, (estoque: number) => boolean>> = {
  com_estoque: (e) => e > 0,
  zerados: (e) => e === 0,
  negativos: (e) => e < 0,
};

/**
 * Filtro da aba Estoque: o de produtos, mais situação (só age com um dos dois marcado) e nível de estoque (só age com
 * 1 ou 2 dos 3 marcados). O estoque vem de fora (o catálogo não conhece o módulo de estoque).
 */
export function filtrarEstoqueV1<P extends ProdutoCatalogavel>(
  produtos: readonly P[],
  filtro: FiltroDeProdutosV1 & { readonly marcados: readonly string[] },
  estoqueDe: (produto: P) => number,
  validos?: ClassificacoesValidas,
): P[] {
  const situacao = filtro.marcados.filter((f) => f === 'ativos' || f === 'inativos');
  const niveis = filtro.marcados.filter((f) => f in NIVEIS);
  return produtos.filter((p) => {
    if (!casaComFiltroDeProdutos(p, filtro, validos)) return false;
    if (situacao.length === 1 && (situacao[0] === 'ativos') !== (p.ativo !== false)) return false;
    if (niveis.length === 0 || niveis.length === 3) return true;
    const estoque = estoqueDe(p);
    return niveis.some((n) => NIVEIS[n]?.(estoque));
  });
}

/** Opções dos seletores múltiplos: as classificações e, por último, a sentinela. */
export const opcoesDoFiltroV1 = (lista: readonly Classificacao[], eixo: Eixo): { id: string; label: string }[] => [
  ...lista.map((c) => ({ id: c.id, label: c.nome ?? '' })),
  eixo === 'categoria' ? { id: SEM_CATEGORIA, label: 'Sem categoria' } : { id: SEM_COLECAO, label: 'Sem coleção' },
];

// --- Catálogo do PDV ----------------------------------------------------------------------------------------------

/** Sentinela do grupo "Outros" do PDV (filtro e grupo). */
export const OUTROS_PDV = 'uncategorized';

export const produtosAtivosV1 = <P extends ProdutoCatalogavel>(produtos: readonly P[]): P[] =>
  produtos.filter((p) => p.ativo !== false);

/** Venda como o ranking a lê: só a data e as linhas (formato gravado hoje). */
export interface VendaParaRankingV1 {
  readonly criadoEm?: unknown;
  readonly itens?: readonly {
    readonly produtoId?: string;
    readonly categoriaId?: string | null;
    readonly quantidade?: unknown;
  }[];
}

/**
 * Unidades vendidas por categoria nos últimos 6 meses (PDVCAT-*), com "agora" injetado. A categoria é a gravada na
 * linha, senão a atual do produto; venda sem data fica de fora.
 */
export function contarVendasPorCategoriaV1(
  vendas: readonly VendaParaRankingV1[],
  categoriaDoProduto: ReadonlyMap<string, string>,
  agora: Date,
): Record<string, number> {
  const desde = subtrairMeses(agora, 6);
  const contagem: Record<string, number> = {};
  for (const venda of vendas) {
    const data = dataDoInstante(venda.criadoEm);
    if (!data || data < desde) continue;
    for (const item of venda.itens ?? []) {
      const categoriaId = item.categoriaId || categoriaDoProduto.get(item.produtoId ?? '');
      if (categoriaId) contagem[categoriaId] = (contagem[categoriaId] ?? 0) + Number(item.quantidade || 0);
    }
  }
  return contagem;
}

/** Categorias pela quantidade vendida (maior primeiro), com desempate pelo nome. */
export const ordenarCategoriasPorVendasV1 = <C extends Classificacao>(
  categorias: readonly C[],
  vendidas: Readonly<Record<string, number>>,
): C[] => [...categorias].sort((a, b) => (vendidas[b.id] ?? 0) - (vendidas[a.id] ?? 0) || compararPorNome(a, b));

/**
 * Grupos do catálogo do PDV: cada categoria (na ordem dada, só as selecionadas quando há seleção) com os produtos que
 * casam com a busca, por nome; por último, "Outros" (sem categoria ou com categoria excluída).
 */
export function agruparCatalogoDoPdvV1<P extends ProdutoCatalogavel>(
  produtosAtivos: readonly P[],
  categoriasOrdenadas: readonly Classificacao[],
  termo: string,
  selecionadas: readonly string[],
): Subgrupo<P>[] {
  const buscados = produtosAtivos.filter((p) => contemTermoV1(p.nome ?? '', termo));
  const ativa = (id: string) => selecionadas.length === 0 || selecionadas.includes(id);
  const ids = new Set(categoriasOrdenadas.map((c) => c.id));
  const grupos: Subgrupo<P>[] = categoriasOrdenadas
    .filter((c) => ativa(c.id))
    .flatMap((c) => {
      const produtos = ordenarPorNome(buscados.filter((p) => p.categoriaId === c.id));
      return produtos.length > 0 ? [{ id: c.id, nome: c.nome ?? '', produtos }] : [];
    });
  const outros = ordenarPorNome(buscados.filter((p) => !p.categoriaId || !ids.has(p.categoriaId)));
  if (outros.length > 0 && ativa(OUTROS_PDV)) grupos.push({ id: OUTROS_PDV, nome: 'Outros', produtos: outros });
  return grupos;
}
