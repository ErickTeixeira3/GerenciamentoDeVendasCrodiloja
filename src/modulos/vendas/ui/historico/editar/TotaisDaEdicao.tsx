// O desconto e os totais da venda editada (F5-T04.b; VENEDI-07, VENEDI-08): o desconto em R$ (com "Zerar"), o
// subtotal, o desconto, o valor final e o lucro bruto estimado.
import { useId } from 'react';

import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import type { EdicaoDaVenda } from './useEditarVenda';
import css from './TotaisDaEdicao.module.css';

export function TotaisDaEdicao({ edicao }: { readonly edicao: EdicaoDaVenda }) {
  const id = useId();
  const { totais, desconto } = edicao;
  return (
    <div className={css.totais}>
      <div className={css.linhaDoDesconto}>
        <label htmlFor={id} className={css.rotuloDoDesconto}>
          {t('vendas.editar.desconto')}
        </label>
        <div className={css.campoDoDesconto}>
          <input
            id={id}
            type="number"
            step="0.01"
            min="0"
            max={reaisDeCentavos(totais.subtotalCentavos)}
            className={css.desconto}
            value={desconto}
            onChange={(e) => edicao.digitarDesconto(e.target.value)}
          />
          <button type="button" className={css.zerar} onClick={edicao.zerarDesconto}>
            {t('vendas.editar.zerar')}
          </button>
        </div>
      </div>

      <div className={css.fechamento}>
        <div className={css.linhaDoSubtotal}>
          <span>{t('vendas.editar.subtotal')}</span>
          <span className={css.forte}>{formatarReaisV1(reaisDeCentavos(totais.subtotalCentavos))}</span>
        </div>
        {desconto > 0 && (
          <div className={css.linhaDoValorDoDesconto}>
            <span>{t('vendas.editar.descontoResumo')}</span>
            <span className={css.maisForte}>- {formatarReaisV1(desconto)}</span>
          </div>
        )}
        <div className={css.valorFinal}>
          <span>{t('vendas.editar.valorFinal')}</span>
          <span>{formatarReaisV1(reaisDeCentavos(totais.totalCentavos))}</span>
        </div>
        <div className={css.linhaDoLucro}>
          <span>{t('vendas.editar.lucro')}</span>
          <span className={css.lucro}>{formatarReaisV1(reaisDeCentavos(totais.lucroEstimadoCentavos))}</span>
        </div>
      </div>
    </div>
  );
}
