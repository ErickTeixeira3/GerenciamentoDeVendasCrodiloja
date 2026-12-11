// O fechamento do carrinho (F5-T03.b1; antes `PDVView.jsx` 653-789; PDVVEN-17 a PDVVEN-22): a forma de pagamento,
// com o desconto de cada uma; o resumo (subtotal, desconto, promoções, desconto da forma e total); e "Finalizar",
// que mostra "Gravando..." e fica travado enquanto a venda é gravada (M10).
import { ArrowRight, Banknote, CreditCard, QrCode, type LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { ajusteLigado, FORMAS_V1, textoDoAjusteV1, type ConfigDePagamentos } from '@modulos/pagamentos/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import type { ResultadoDoCheckoutV1 } from '../../../dominio/checkout/checkoutV1';
import { reaisV1 } from './formato';
import css from './Fechamento.module.css';

/** O registro `pagamentos.formas` não conhece a interface: os ícones das formas de hoje ficam aqui. */
const ICONES: Readonly<Record<string, LucideIcon>> = { pix: QrCode, dinheiro: Banknote, debito: CreditCard };

interface Props {
  /** O bloco de descontos, em cima. */
  readonly descontos: ReactNode;
  readonly checkout: ResultadoDoCheckoutV1;
  readonly pagamentos: ConfigDePagamentos;
  readonly forma: string;
  readonly aoEscolherForma: (forma: string) => void;
  readonly gravando: boolean;
  readonly aoFinalizar: () => void;
}

export function FechamentoDaVenda({
  descontos,
  checkout,
  pagamentos,
  forma,
  aoEscolherForma,
  gravando,
  aoFinalizar,
}: Props) {
  const comDesconto = checkout.descontoCentavos > 0;
  return (
    <>
      {descontos}

      <div>
        <div className={css.tituloDoPagamento}>{t('pdv.pagamento.titulo')}</div>
        <div className={css.formas}>
          {FORMAS_V1.entradas().map(([id, dados]) => {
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
          {checkout.promocoesAplicadas.length > 0 && (
            <div className={css.promocoes}>
              {checkout.promocoesAplicadas.map((p, i) => (
                // A mesma promoção pode aparecer mais de uma vez; a posição é a chave, como antes.
                // eslint-disable-next-line react/no-array-index-key
                <div key={i} className={css.linhaVerde}>
                  <span>{p.nome}:</span>
                  <span>- {reaisV1(p.descontoCentavos)}</span>
                </div>
              ))}
            </div>
          )}
          {checkout.formaCentavos > 0 && checkout.ajusteDaForma && (
            <div className={classes(css.linhaVerde, css.linhaDaForma)}>
              <span>
                {forma.toUpperCase()} ({textoDoAjusteV1(checkout.ajusteDaForma)}):
              </span>
              <span>- {reaisV1(checkout.formaCentavos)}</span>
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
          title={t('pdv.finalizar.titulo')}
          disabled={gravando}
          aria-busy={gravando}
          onClick={aoFinalizar}
        >
          {gravando ? (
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
