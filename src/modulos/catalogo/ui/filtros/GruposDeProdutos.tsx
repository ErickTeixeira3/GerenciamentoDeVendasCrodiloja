// Os produtos divididos pelo agrupamento (F5-T05.a): o grupo principal (categoria ou coleção) com o total e, dentro,
// os subgrupos com a contagem. A lista põe cartões numa grade; o estoque, linhas; a reposição usa a versão compacta.
// Antes, três cópias no `ProdutosManager.jsx` (1234-1328, 2153-2243, 3308-3492).
import { Layers, Tag } from 'lucide-react';
import type { ReactNode } from 'react';

import { t } from '@plataforma/i18n/t';
import { ListaVirtualizada } from '@plataforma/ui/componentes/ListaVirtualizada';
import type { Eixo, Grupo } from '../../dominio/catalogoV1';
import css from './GruposDeProdutos.module.css';

export interface PropsDosGrupos<P> {
  readonly grupos: readonly Grupo<P>[];
  readonly agrupamento: Eixo;
  readonly item: (produto: P) => ReactNode;
  /** `grade` (lista), `linhas` (estoque) ou `reposicao` (compacta). */
  readonly variante: 'grade' | 'linhas' | 'reposicao';
}

export function GruposDeProdutos<P extends { readonly id: string }>({
  grupos,
  agrupamento,
  item,
  variante,
}: PropsDosGrupos<P>) {
  const porCategoria = agrupamento === 'categoria';
  const compacta = variante === 'reposicao';
  const total = (n: number) =>
    compacta
      ? t(n === 1 ? 'catalogo.grupos.item' : 'catalogo.grupos.itens', { n })
      : t(n === 1 ? 'catalogo.grupos.produto' : 'catalogo.grupos.produtos', { n });
  return grupos.map((grupo) => (
    <div key={grupo.id} className={compacta ? css.grupoCompacto : css.grupo}>
      <div className={compacta ? css.cabecalhoCompacto : css.cabecalho}>
        {compacta ? (
          <div className={css.tituloCompacto}>
            {porCategoria ? (
              <Tag size={16} className={css.corCategoria} aria-hidden="true" />
            ) : (
              <Layers size={16} className={css.corColecao} aria-hidden="true" />
            )}
            <span className={css.nomeCompacto}>{grupo.nome}</span>
          </div>
        ) : (
          <div className={css.titulo}>
            <div className={`${css.iconeDoGrupo} ${porCategoria ? css.iconeCategoria : css.iconeColecao}`}>
              {porCategoria ? <Tag size={18} aria-hidden="true" /> : <Layers size={18} aria-hidden="true" />}
            </div>
            <h2 className={css.nome}>{grupo.nome}</h2>
          </div>
        )}
        <span className={`badge badge-primary ${compacta ? css.totalCompacto : css.total}`}>{total(grupo.total)}</span>
      </div>
      <div className={compacta ? css.subgruposCompactos : css.subgrupos}>
        {grupo.subgrupos.map((sub) => (
          <div key={sub.id} className={css[`subgrupo_${variante}`]}>
            {compacta ? (
              <div className={css.subcabecalhoCompacto}>
                {porCategoria ? (
                  <Layers size={12} className={css.corColecao} aria-hidden="true" />
                ) : (
                  <Tag size={12} className={css.corCategoria} aria-hidden="true" />
                )}
                <span>{sub.nome}</span>
                <span className={css.contagemCompacta}>({sub.produtos.length})</span>
              </div>
            ) : (
              <div className={css.subcabecalho}>
                {porCategoria ? (
                  <Layers size={14} className={css.corColecao} aria-hidden="true" />
                ) : (
                  <Tag size={14} className={css.corCategoria} aria-hidden="true" />
                )}
                <span className={css.nomeDoSubgrupo}>{sub.nome}</span>
                <span className={css.contagem}>{sub.produtos.length}</span>
              </div>
            )}
            <ListaVirtualizada
              itens={sub.produtos}
              alturaEstimada={variante === 'grade' ? 220 : 84}
              className={css[`itens_${variante}`]}
              renderizarItem={(p) => item(p)}
            />
          </div>
        ))}
      </div>
    </div>
  ));
}
