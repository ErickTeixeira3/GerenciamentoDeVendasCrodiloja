// A grade de preços por grupo (F5-T06.b; antes `RegraPrecoModal.jsx` 779-959, uma cópia para categorias e outra para
// coleções; REGRA-13): um cartão por item, com quantos produtos ele tem, o preço da origem (máscara de
// hoje) e o "X" que tira o preço. O cartão com preço fica em destaque. Desde a F13-T04, os itens são as categorias ou
// as coleções como entidades.
import { X } from 'lucide-react';

import { lerCampoDeReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { acaoDoItem, t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { CurrencyInput } from '@plataforma/ui/componentes/CurrencyInput';
import type { ItemComNome } from '../regrasDaTela';
import type { PrecosDigitados } from './formularioDaRegra';
import css from './PriceOverrideGrid.module.css';

interface Props {
  /** Os itens já em ordem. */
  readonly itens: readonly ItemComNome[];
  readonly precos: PrecosDigitados;
  readonly produtosPorItem: ReadonlyMap<string, number>;
  readonly vazio: string;
  readonly tituloDoRemover: string;
  readonly aoMudar: (id: string, texto: string | null) => void;
}

export function PriceOverrideGrid({ itens, precos, produtosPorItem, vazio, tituloDoRemover, aoMudar }: Props) {
  if (itens.length === 0) return <div className={css.vazio}>{vazio}</div>;
  return (
    <div className={css.grade}>
      {itens.map((item) => {
        const texto = precos[item.id] ?? '';
        const comPreco = lerCampoDeReaisV1(texto) > 0;
        const { nome } = item;
        return (
          <div key={item.id} className={classes(css.cartao, comPreco && css.comPreco)}>
            <div className={css.topo}>
              <span className={css.nome}>{nome}</span>
              <span className={css.quantos}>
                {t('precos.regra.produtosDoItem', { n: produtosPorItem.get(item.id) ?? 0 })}
              </span>
            </div>
            <div className={css.linha}>
              <CurrencyInput
                className={css.preco}
                aria-label={nome}
                placeholder={t('precos.regra.precoPadrao')}
                texto={texto}
                aoMudar={(novo) => aoMudar(item.id, novo)}
              />
              {comPreco && (
                <button
                  type="button"
                  className={css.remover}
                  title={tituloDoRemover}
                  aria-label={acaoDoItem(tituloDoRemover, nome)}
                  onClick={() => aoMudar(item.id, null)}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
