// A busca das telas de produtos (F5-T05.a): a da lista, a do estoque, a das categorias e coleções e a da reposição em
// lote, com o botão de limpar quando há texto. O visual de hoje (`ProdutosManager.jsx` 1007-1052, 1881-1926,
// 2289-2334 e 3163-3181).
import { Search, X } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import css from './FiltrosDeProdutos.module.css';

export type VarianteDaBusca = 'lista' | 'estoque' | 'taxonomia' | 'reposicao';

export interface PropsDoCampoDeBusca {
  readonly valor: string;
  readonly aoMudar: (valor: string) => void;
  readonly placeholder: string;
  readonly variante?: VarianteDaBusca;
}

const CLASSES: Readonly<Record<VarianteDaBusca, string | undefined>> = {
  lista: css.busca,
  estoque: `${css.busca} ${css.buscaDoEstoque}`,
  taxonomia: `${css.busca} ${css.buscaDaTaxonomia}`,
  reposicao: css.buscaDaReposicao,
};

export function CampoDeBusca({ valor, aoMudar, placeholder, variante = 'lista' }: PropsDoCampoDeBusca) {
  const grande = variante === 'lista' || variante === 'estoque';
  return (
    <div className={CLASSES[variante]}>
      <Search size={grande ? 18 : 16} className={css.lupa} aria-hidden="true" />
      <input
        type="text"
        aria-label={placeholder}
        placeholder={placeholder}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        className={`${css.campo} ${valor ? css.comTexto : ''}`}
      />
      {valor && (
        <button
          type="button"
          onClick={() => aoMudar('')}
          title={variante === 'reposicao' ? undefined : t('comum.busca.limpar')}
          aria-label={t('comum.busca.limpar')}
          className={css.limparBusca}
        >
          <X size={grande ? 16 : 15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
