// O desconto e os totais da venda editada (F5-T04.b, F7-T04; VENEDI-07, VENEDI-08; D-29, D-30): desconto manual,
// ajustes automáticos com interruptor (quando `checkout@2`), subtotal, valor final e lucro apenas com `custo.ver`.
import { useId } from 'react';

import { reaisDeCentavos } from '@plataforma/dominio/dinheiro';
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import { ToggleSwitch } from '@plataforma/ui/componentes/ToggleSwitch';
import type { EdicaoDaVenda } from './useEditarVenda';
import css from './TotaisDaEdicao.module.css';

export function TotaisDaEdicao({ edicao }: { readonly edicao: EdicaoDaVenda }) {
  const id = useId();
  const { totais, desconto } = edicao;
  const descontoExibido = reaisDeCentavos(totais.descontoCentavos);
  const automaticos = totais.ajustesDaTela.filter((a) => a.automatico);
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

      {automaticos.map((ajuste) => (
        <div key={ajuste.chave} className={css.linhaDoSubtotal}>
          <span>{ajuste.nome}</span>
          <div className={css.campoDoDesconto}>
            {!ajuste.desligado && (
              <span className={css.maisForte}>- {formatarReaisV1(reaisDeCentavos(ajuste.valorCentavos))}</span>
            )}
            <ToggleSwitch
              ligado={!ajuste.desligado}
              rotulo={ajuste.nome}
              aoMudar={() => edicao.alternarDescontoDesligado(ajuste.chave)}
            />
          </div>
        </div>
      ))}

      <div className={css.fechamento}>
        <div className={css.linhaDoSubtotal}>
          <span>{t('vendas.editar.subtotal')}</span>
          <span className={css.forte}>{formatarReaisV1(reaisDeCentavos(totais.subtotalCentavos))}</span>
        </div>
        {descontoExibido > 0 && (
          <div className={css.linhaDoValorDoDesconto}>
            <span>{t('vendas.editar.descontoResumo')}</span>
            <span className={css.maisForte}>- {formatarReaisV1(descontoExibido)}</span>
          </div>
        )}
        <div className={css.valorFinal}>
          <span>{t('vendas.editar.valorFinal')}</span>
          <span>{formatarReaisV1(reaisDeCentavos(totais.totalCentavos))}</span>
        </div>
        {edicao.veCusto && (
          <div className={css.linhaDoLucro}>
            <span>{t('vendas.editar.lucro')}</span>
            <span className={css.lucro}>{formatarReaisV1(reaisDeCentavos(totais.lucroEstimadoCentavos))}</span>
          </div>
        )}
      </div>
    </div>
  );
}
