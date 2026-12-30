// A origem, a forma de pagamento e as observações da venda editada (F5-T04.b; VENEDI-02 a VENEDI-04).
import { Banknote, CreditCard, QrCode, type LucideIcon } from 'lucide-react';

import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';
import { classes } from '@plataforma/ui/componentes/classes';
import type { EdicaoDaVenda, OrigemDaEdicao } from './useEditarVenda';
import css from './DadosDaEdicao.module.css';

/** O registro `pagamentos.formas` não conhece a interface: os ícones das formas de hoje ficam aqui. */
const ICONES: Readonly<Record<string, LucideIcon>> = { pix: QrCode, dinheiro: Banknote, debito: CreditCard };

interface Props {
  readonly edicao: EdicaoDaVenda;
  readonly origens: readonly OrigemDaEdicao[];
}

export function DadosDaEdicao({ edicao, origens }: Props) {
  return (
    <div className={css.dados}>
      <Field rotulo={t('vendas.editar.origem')} classeDoRotulo={css.rotulo}>
        {(campo) => (
          <>
            {' '}
            <select
              {...campo}
              className={classes(css.campo, css.select)}
              value={edicao.origemId}
              onChange={(e) => edicao.escolherOrigem(e.target.value)}
            >
              {origens.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
            {edicao.origemTrocada && (
              <button
                type="button"
                className={css.reaplicar}
                onClick={edicao.reaplicarPrecos}
                disabled={edicao.origemPendente}
              >
                {t('vendas.editar.reaplicarPrecos')}
              </button>
            )}
          </>
        )}
      </Field>

      <fieldset className={css.grupo}>
        <legend className={classes(css.rotulo, css.legenda)}>{t('vendas.editar.forma')}</legend>
        <div className={css.formas}>
          {edicao.formas.entradas().map(([formaId, forma]) => {
            const Icone = ICONES[formaId] ?? CreditCard;
            const escolhida = edicao.forma === formaId;
            return (
              <button
                key={formaId}
                type="button"
                className={classes(css.forma, escolhida && css.formaEscolhida)}
                aria-pressed={escolhida}
                onClick={() => edicao.escolherForma(formaId)}
              >
                <Icone size={14} aria-hidden="true" />
                {forma.rotulo}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Field rotulo={t('vendas.editar.observacoes')} className={css.linhaInteira} classeDoRotulo={css.rotulo}>
        {(campo) => (
          <input
            {...campo}
            type="text"
            className={css.campo}
            value={edicao.observacoes}
            onChange={(e) => edicao.escreverObservacoes(e.target.value)}
            placeholder={t('vendas.editar.observacoesExemplo')}
          />
        )}
      </Field>
    </div>
  );
}
