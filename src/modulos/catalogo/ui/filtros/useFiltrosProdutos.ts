// O pipeline único de filtros de produtos (F5-T05.a): a lista, o estoque e a reposição em lote usam o mesmo — busca
// pelo nome, categorias, coleções e o agrupamento (categoria > coleção ou o contrário). Antes, três cópias no
// `ProdutosManager.jsx` (217-228, 586-610). O estoque soma os seus filtros pelo `filtrar` e pelo `extra`.
import { useMemo } from 'react';

import { useEstadoDaAba } from '@plataforma/ui/layout/abas';

import {
  agruparProdutosV1,
  filtrarProdutosV1,
  opcoesDoFiltroV1,
  type Classificacao,
  type ClassificacoesValidas,
  type Eixo,
  type FiltroDeProdutosV1,
  type Grupo,
  type ProdutoCatalogavel,
} from '../../dominio/catalogoV1';

export interface EntradaDosFiltros<P extends ProdutoCatalogavel> {
  /** Em A-Z. */
  readonly produtos: readonly P[];
  readonly categorias: readonly Classificacao[];
  readonly colecoes: readonly Classificacao[];
  /** Outro filtro no lugar do de produtos (o do estoque soma situação e nível). */
  readonly filtrar?: (produtos: readonly P[], filtro: FiltroDeProdutosV1, validos?: ClassificacoesValidas) => P[];
  /** Os filtros a mais de quem usa: contam em "tem filtro" e são limpos em "Limpar filtros". */
  readonly extra?: { readonly ativo: boolean; readonly limpar: () => void };
  /** O agrupamento guardado por quem usa (a reposição o mantém entre uma abertura e outra, como hoje). */
  readonly agrupamentoGuardado?: readonly [Eixo, (eixo: Eixo) => void];
  /** Guarda a busca e os filtros na seção, para sobreviverem à troca de aba (`useEstadoDaAba`). */
  readonly chave?: string;
}

export interface FiltrosDeProdutos<P> {
  readonly busca: string;
  readonly setBusca: (busca: string) => void;
  readonly categorias: readonly string[];
  readonly setCategorias: (ids: string[]) => void;
  readonly colecoes: readonly string[];
  readonly setColecoes: (ids: string[]) => void;
  readonly agrupamento: Eixo;
  readonly setAgrupamento: (eixo: Eixo) => void;
  readonly temFiltro: boolean;
  readonly limpar: () => void;
  readonly filtrados: P[];
  readonly grupos: Grupo<P>[];
  readonly opcoesDeCategoria: { id: string; label: string }[];
  readonly opcoesDeColecao: { id: string; label: string }[];
}

export function useFiltrosProdutos<P extends ProdutoCatalogavel>({
  produtos,
  categorias: listaDeCategorias,
  colecoes: listaDeColecoes,
  filtrar = filtrarProdutosV1,
  extra,
  agrupamentoGuardado,
  chave,
}: EntradaDosFiltros<P>): FiltrosDeProdutos<P> {
  const guardar = (campo: string) => (chave ? `${chave}.${campo}` : undefined);
  const [busca, setBusca] = useEstadoDaAba(guardar('busca'), '');
  const [categorias, setCategorias] = useEstadoDaAba<string[]>(guardar('categorias'), []);
  const [colecoes, setColecoes] = useEstadoDaAba<string[]>(guardar('colecoes'), []);
  const proprio = useEstadoDaAba<Eixo>(guardar('agrupamento'), 'categoria');
  const [agrupamento, setAgrupamento] = agrupamentoGuardado ?? proprio;

  const validos = useMemo<ClassificacoesValidas>(
    () => ({
      categorias: new Set(listaDeCategorias.map((c) => c.id)),
      colecoes: new Set(listaDeColecoes.map((c) => c.id)),
    }),
    [listaDeCategorias, listaDeColecoes],
  );
  const filtrados = useMemo(
    () => filtrar(produtos, { termo: busca, categorias, colecoes }, validos),
    [filtrar, produtos, busca, categorias, colecoes, validos],
  );
  const grupos = useMemo(
    () => agruparProdutosV1(filtrados, listaDeCategorias, listaDeColecoes, agrupamento),
    [filtrados, listaDeCategorias, listaDeColecoes, agrupamento],
  );
  const opcoesDeCategoria = useMemo(() => opcoesDoFiltroV1(listaDeCategorias, 'categoria'), [listaDeCategorias]);
  const opcoesDeColecao = useMemo(() => opcoesDoFiltroV1(listaDeColecoes, 'colecao'), [listaDeColecoes]);

  return {
    busca,
    setBusca,
    categorias,
    setCategorias,
    colecoes,
    setColecoes,
    agrupamento,
    setAgrupamento,
    temFiltro: Boolean(busca) || categorias.length > 0 || colecoes.length > 0 || Boolean(extra?.ativo),
    limpar: () => {
      setBusca('');
      setCategorias([]);
      setColecoes([]);
      extra?.limpar();
    },
    filtrados,
    grupos,
    opcoesDeCategoria,
    opcoesDeColecao,
  };
}
