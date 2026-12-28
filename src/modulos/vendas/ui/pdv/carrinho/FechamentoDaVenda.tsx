// O fechamento do carrinho (F5-T03.b1, F7-T02; PDVVEN-17 a PDVVEN-22): a forma de pagamento, os descontos em
// cascata (checkout@2), o resumo (subtotal, desconto total e total a pagar) e "Finalizar" (M10).
import { ArrowRight, Banknote, CreditCard, QrCode, type LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import {
  ajusteLigado,
  textoDoAjusteV1,
  type ConfigDePagamentos,
  type FormasDePagamento,
} from '@modulos/pagamentos/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import type { ResultadoDoCheckoutV2 } from '../../../dominio/checkout/checkoutV2';
import { reaisV1 } from './formato';
import css from './Fechamento.module.css';

const ICONES: Readonly<Record<string, LucideIcon>> = { pix: QrCode, dinheiro: Banknote, debito: CreditCard };

interface Props {
  /** O bloco de descontos, em cima. */
  readonly descontos: ReactNode;
  readonly checkout: ResultadoDoCheckoutV2;
  readonly pagamentos: ConfigDePagamentos;
  /** As formas registradas, um botão por forma: o registro montado na raiz de composição (F14-T02.b). */
  readonly formas: FormasDePagamento;
  readonly forma: string;
  readonly aoEscolherForma: (forma: string) => void;
  readonly gravando: boolean;
  readonly aoFinalizar: () => void;
  /** Sem a ação "venda.registrar" ou em modo somente leitura, "Finalizar" fica desligado (F12-T04, AF-17). */
  readonly podeFinalizar?: boolean;
}

export function FechamentoDaVenda({
  descontos,
  checkout,
  pagamentos,
  formas,
  forma,
  aoEscolherForma,
  gravando,
  aoFinalizar,
  podeFinalizar = true,
}: Props) {
  const comDesconto = checkout.descontoCentavos > 0;
  return (
    <>
      {descontos}

      <div>
        <div className={css.tituloDoPagamento}>{t('pdv.pagamento.titulo')}</div>
        <div className={css.formas}>
          {formas.entradas().map(([id, dados]) => {
            const Icone = ICONES[id] ?? CreditCard;
            const escolhida = forma === id;
            const desconto = ajusteLigado(pagamentos, id, 'desconto');
            return (
              <button
                key={id}
                type="button"
                className={classes(css.forma, escolhida && css.formaEscolhida)}
                style={{ '--cor-da-forma': dados.cor } as CSSProperties}
                aria-pressed={escolhida}
                disabled={gravando}
                onClick={() => aoEscolherForma(id)}
              >
                <Icone size={16} aria-hidden="true" />
                <span>{dados.rotulo}</span>
                {desconto && <span className={css.descontoDaForma}>{textoDoAjusteV1(desconto, true)}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className={css.totalEAcao}>
        <div className={css.resumo}>
          <div className={css.subtotal}>
            <span>{t('pdv.resumo.subtotal')}</span>
            <span>{reaisV1(checkout.subtotalCentavos)}</span>
          </div>
          {comDesconto && (
            <div className={css.descontoNoResumo}>
              <span>{t('pdv.resumo.desconto')}</span>
              <span>- {reaisV1(checkout.descontoCentavos)}</span>
            </div>
          )}
          <div className={classes(css.total, comDesconto && css.totalComDesconto)}>
            <span className={css.rotuloDoTotal}>{t('pdv.resumo.total')}</span>
            <span className={css.valorDoTotal}>{reaisV1(checkout.totalCentavos)}</span>
          </div>
        </div>

        <button
          type="button"
          className={css.finalizar}
          title={t(podeFinalizar ? 'pdv.finalizar.titulo' : 'pdv.finalizar.somenteLeitura.titulo')}
          disabled={gravando || !podeFinalizar}
          aria-busy={gravando}
          onClick={aoFinalizar}
        >
          {!podeFinalizar ? (
            <span className={css.textoDoFinalizar}>{t('pdv.finalizar.somenteLeitura')}</span>
          ) : gravando ? (
            <span className={css.textoDoFinalizar}>{t('pdv.finalizar.gravando')}</span>
          ) : (
            <>
              <span className={css.textoDoFinalizar}>{t('pdv.finalizar.texto')}</span>
              <ArrowRight size={20} className={css.iconeDoFinalizar} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </>
  );
}
