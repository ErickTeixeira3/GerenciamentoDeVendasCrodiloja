// A barra do carrinho no celular em pé e no tablet em pé (F5-T03.b2; antes `PDVView.jsx` 1674-1730; PDVVEN-31): as
// unidades, "Toque para fechar a venda", o total e "Pagar". Um toque abre a folha com o carrinho. Virou um botão.
import { ArrowRight } from 'lucide-react';

import type { Centavos } from '@plataforma/dominio/dinheiro';
import { t } from '@plataforma/i18n/t';
import { reaisV1 } from './carrinho/formato';
import css from './BarraDoCarrinho.module.css';

interface Props {
  readonly unidades: number;
  readonly totalCentavos: Centavos;
  readonly aoAbrir: () => void;
}

export function BarraDoCarrinho({ unidades, totalCentavos, aoAbrir }: Props) {
  return (
    <button type="button" className={css.barra} onClick={aoAbrir}>
      <span className={css.resumo}>
        <span className={css.unidades}>{unidades}</span>
        <span className={css.textos}>
          <span className={css.convite}>{t('pdv.barra.convite')}</span>
          <span className={css.total}>{reaisV1(totalCentavos)}</span>
        </span>
      </span>
      <span className={css.pagar}>
        <span>{t('pdv.barra.pagar')}</span>
        <ArrowRight size={18} aria-hidden="true" />
      </span>
    </button>
  );
}
