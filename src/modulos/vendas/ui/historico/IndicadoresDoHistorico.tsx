// Os indicadores do histórico (F5-T04.a; VENHIS-05 a VENHIS-09): faturamento (com o total sem a regra da origem entre
// parênteses, quando maior), ticket médio, pedidos, itens e lucro bruto estimado (menos o custo e a taxa). Desde a
// F14-T04.c (D-105), o lucro é calculado no botão, num período de até 92 dias, e pode ser recalculado depois de vendas novas.
// Desde a F14-T05 (AF-51), os indicadores que não puderam ser calculados dão lugar ao motivo, e não aos da página.
import { DIAS_MAXIMOS_DO_LUCRO } from '../../dominio/periodoDoHistorico';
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
}

/** O lucro do período, só para quem vê custo (D-29): ausente, o cartão não aparece. */
export interface LucroDoHistorico {
  /** Em reais, como os outros indicadores; `null` antes do pedido, durante o cálculo e na falha. */
  readonly valor: number | null;
  readonly calculando: boolean;
  /** Houve venda, edição ou cancelamento no período depois do cálculo. */
  readonly desatualizado: boolean;
  /** O período do filtro tem até 92 dias. */
  readonly cabe: boolean;
  readonly erro: string | null;
  readonly calcular: () => void;
}

function CartaoDoLucro({ lucro }: { readonly lucro: LucroDoHistorico }) {
  const { valor, calculando, desatualizado, cabe, erro, calcular } = lucro;
  return (
    <div className={css.cartao}>
      <div className={css.rotulo}>{t('vendas.historico.lucro')}</div>
      {valor !== null && <div className={classes(css.valor, css.lucro)}>{formatarReaisV1(valor)}</div>}
      {erro !== null && (
        <p role="alert" className={css.aviso}>
          {erro}
        </p>
      )}
      {valor === null && !calculando && !cabe && (
        <p className={css.aviso}>{t('vendas.historico.lucroPeriodo', { dias: DIAS_MAXIMOS_DO_LUCRO })}</p>
      )}
      {(valor === null || desatualizado) && (
        <button type="button" className={css.calcular} disabled={calculando || !cabe} onClick={calcular}>
          {t(
            calculando
              ? 'vendas.historico.calculandoLucro'
              : valor === null
                ? 'vendas.historico.calcularLucro'
                : 'vendas.historico.recalcularLucro',
          )}
        </button>
      )}
    </div>
  );
}

export function IndicadoresDoHistorico({
  indicadores: i,
  lucro,
  erro = null,
}: {
  readonly indicadores: IndicadoresFormatados;
  readonly lucro?: LucroDoHistorico | undefined;
  /** O motivo, quando os indicadores não puderam ser calculados: o cartão do motivo fica no lugar deles. */
  readonly erro?: string | null | undefined;
}) {
  if (erro !== null) {
    return (
      <div className={css.grade}>
        <div role="alert" className={classes(css.cartao, css.falha)}>
          {t('vendas.historico.erroDosIndicadores', { mensagem: erro })}
        </div>
        {lucro && <CartaoDoLucro lucro={lucro} />}
      </div>
    );
  }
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
      {lucro && <CartaoDoLucro lucro={lucro} />}
    </div>
  );
}
