// Os indicadores do histórico (F5-T04.a; VENHIS-05 a VENHIS-09): faturamento (com o total sem a regra da origem entre
// parênteses, quando maior), ticket médio, pedidos, itens e lucro bruto estimado (menos o custo e a taxa).
import { formatarReaisV1 } from '@plataforma/dominio/dinheiroLegado';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import css from './IndicadoresDoHistorico.module.css';

export interface IndicadoresFormatados {
  readonly faturamento: number;
  readonly semRegra: number;
  readonly ticket: number;
  readonly pedidos: number;
  readonly itens: number;
  readonly lucro: number | null;
}

export function IndicadoresDoHistorico({ indicadores: i }: { readonly indicadores: IndicadoresFormatados }) {
  return (
    <div className={css.grade}>
      <div className={css.cartao}>
        <div className={css.rotulo}>{t('vendas.historico.faturamento')}</div>
        <div className={classes(css.valor, css.faturamento)}>
          <span>{formatarReaisV1(i.faturamento)}</span>
          {i.semRegra > i.faturamento && (
            <span className={css.semRegra}>({formatarReaisV1(i.semRegra).replace('R$ ', '')})</span>
          )}
        </div>
      </div>
      <div className={css.cartao}>
        <div className={css.rotulo}>{t('vendas.historico.ticket')}</div>
        <div className={classes(css.valor, css.ticket)}>{formatarReaisV1(i.ticket)}</div>
      </div>
      <div className={css.cartao}>
        <div className={css.rotulo}>{t('vendas.historico.pedidos')}</div>
        <div className={css.valor}>
          {t(i.pedidos === 1 ? 'vendas.historico.umPedido' : 'vendas.historico.nPedidos', { n: i.pedidos })}
        </div>
      </div>
      <div className={css.cartao}>
        <div className={css.rotulo}>{t('vendas.historico.itens')}</div>
        <div className={classes(css.valor, css.itens)}>{t('vendas.historico.unidades', { n: i.itens })}</div>
      </div>
      {i.lucro !== null && (
        <div className={css.cartao}>
          <div className={css.rotulo}>{t('vendas.historico.lucro')}</div>
          <div className={classes(css.valor, css.lucro)}>{formatarReaisV1(i.lucro)}</div>
        </div>
      )}
    </div>
  );
}
