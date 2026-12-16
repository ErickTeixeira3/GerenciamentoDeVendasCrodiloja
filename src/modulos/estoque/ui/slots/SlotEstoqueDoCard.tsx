// Contribuição do estoque ao slot `catalogo.produto.card` (F7-T08; D-73).
import { AlertTriangle } from 'lucide-react';

import type { ProdutoDaTela } from '@modulos/catalogo/publico/ui/telas';
import { t } from '@plataforma/i18n/t';
import type { DadosDoSlot } from '@plataforma/ui/layout/Slots';
import css from './SlotEstoqueDoCard.module.css';

export function SlotEstoqueDoCard({ dados }: { readonly dados: DadosDoSlot }) {
  const produto = dados['produto'] as ProdutoDaTela | undefined;
  if (!produto) return null;
  const negativo = produto.estoque < 0;
  const classeValor = negativo ? css.negativo : produto.estoque === 0 ? css.zerado : '';
  return (
    <div className={css.estoque}>
      <span className={css.rotulo}>{t('catalogo.produto.estoque')}</span>
      <span className={`${css.valor} ${classeValor}`}>
        {negativo && <AlertTriangle size={13} aria-hidden="true" />}
        {t('catalogo.produto.unidades', { n: produto.estoque })}
      </span>
    </div>
  );
}
