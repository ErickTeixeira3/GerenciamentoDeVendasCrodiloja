// Os descontos do carrinho num bloco só (F5-T03.b1; antes `PDVView.jsx` 572-652; PDVVEN-13 a PDVVEN-16; M6): o campo
// do `checkout@1` (R$ ou %), "⚡ Auto" para voltar ao automático e "⚡ Aplicar" para o desconto padrão da regra da
// origem. Um bloco só porque a F7-T02 o refaz (a cascata nova); hoje a máquina do campo é a do domínio.
import { Percent } from 'lucide-react';

import { reaisDeCentavos, type Ajuste, type Centavos } from '@plataforma/dominio/dinheiro';
import { textoDoAjusteV1 } from '@modulos/pagamentos/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';
import { classes } from '@plataforma/ui/componentes/classes';
import {
  alternarTipoDoDesconto,
  aplicarDescontoDaRegra,
  digitarDesconto,
  podeAplicarDescontoDaRegra,
  podeRestaurarAutomatico,
  restaurarAutomatico,
  type CampoDeDesconto,
} from '../../../dominio/checkout/campoDeDesconto';
import { reaisV1 } from './formato';
import css from './Fechamento.module.css';

interface Props {
  readonly campo: CampoDeDesconto;
  readonly aoMudarCampo: (mudar: (campo: CampoDeDesconto) => CampoDeDesconto) => void;
  readonly automatico: Centavos;
  readonly descontoDaRegra: Ajuste | null;
  /** Há desconto na venda (no celular deitado, a linha some sem desconto). */
  readonly comDesconto: boolean;
  readonly travado: boolean;
}

export function BlocoDeDescontos({ campo, aoMudarCampo, automatico, descontoDaRegra, comDesconto, travado }: Props) {
  const emValor = campo.entrada.modo === 'valor';
  const valor = campo.entrada.modo === 'valor' ? reaisDeCentavos(campo.entrada.centavos) : campo.entrada.bp / 100;
  return (
    <div className={classes(css.linhaDoDesconto, !comDesconto && css.semDesconto)}>
      <span className={css.rotuloDoDesconto}>
        <Percent size={14} aria-hidden="true" /> {t('pdv.desconto.rotulo')}
      </span>
      <div className={css.controlesDoDesconto}>
        {podeRestaurarAutomatico(campo, automatico) && (
          <button
            type="button"
            className={classes(css.atalho, css.auto)}
            title={t('pdv.desconto.autoTitulo')}
            disabled={travado}
            onClick={() => aoMudarCampo((atual) => restaurarAutomatico(atual, automatico))}
          >
            {t('pdv.desconto.auto', { valor: reaisV1(automatico) })}
          </button>
        )}
        {descontoDaRegra && podeAplicarDescontoDaRegra(campo, descontoDaRegra) && (
          <button
            type="button"
            className={classes(css.atalho, css.daRegra)}
            title={t('pdv.desconto.regraTitulo')}
            disabled={travado}
            onClick={() => {
              aoMudarCampo((atual) => aplicarDescontoDaRegra(atual, descontoDaRegra));
              toast.info(t('pdv.desconto.regraAplicada'));
            }}
          >
            {t('pdv.desconto.aplicar', { valor: textoDoAjusteV1(descontoDaRegra) })}
          </button>
        )}
        <button
          type="button"
          className={css.tipo}
          disabled={travado}
          onClick={() => aoMudarCampo(alternarTipoDoDesconto)}
        >
          {emValor ? 'R$' : '%'}
        </button>
        <input
          type="number"
          min="0"
          step="any"
          placeholder="0,00"
          aria-label={t('pdv.desconto.campo')}
          className={css.campo}
          value={valor || ''}
          disabled={travado}
          onChange={(e) => {
            const digitado = Number(e.target.value);
            aoMudarCampo((atual) => digitarDesconto(atual, digitado));
          }}
        />
      </div>
    </div>
  );
}
