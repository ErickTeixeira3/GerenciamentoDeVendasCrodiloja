// Os filtros de categoria e de coleção (múltipla seleção) da lista, do estoque e da reposição (F5-T05.a).
import { Layers, Tag } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import { MultiSelect } from '@plataforma/ui/componentes/MultiSelect';
import type { FiltrosDeProdutos } from './useFiltrosProdutos';

export function FiltrosDeClassificacao<P>({
  filtros,
  larguraMinima,
}: {
  readonly filtros: FiltrosDeProdutos<P>;
  readonly larguraMinima?: string;
}) {
  const largura = larguraMinima ? { larguraMinima } : {};
  return (
    <>
      <MultiSelect
        icone={Tag}
        corDoIcone="var(--primary)"
        placeholder={t('catalogo.filtros.todasCategorias')}
        rotuloDeTodos={t('catalogo.filtros.todasCategorias')}
        singular={t('catalogo.filtros.categoria')}
        plural={t('catalogo.filtros.categorias')}
        opcoes={filtros.opcoesDeCategoria}
        selecionados={filtros.categorias}
        aoMudar={filtros.setCategorias}
        corDeDestaque="var(--primary)"
        {...largura}
      />
      <MultiSelect
        icone={Layers}
        corDoIcone="var(--cor-colecao)"
        placeholder={t('catalogo.filtros.todasColecoes')}
        rotuloDeTodos={t('catalogo.filtros.todasColecoes')}
        singular={t('catalogo.filtros.colecao')}
        plural={t('catalogo.filtros.colecoes')}
        opcoes={filtros.opcoesDeColecao}
        selecionados={filtros.colecoes}
        aoMudar={filtros.setColecoes}
        corDeDestaque="var(--cor-colecao)"
        {...largura}
      />
    </>
  );
}
