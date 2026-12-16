// Os descontos do carrinho no checkout@2 (F7-T02; D-09 a D-12, D-31; M6 corrigido): campo de desconto manual
// (R$ ou %, que soma aos demais) e lista de descontos automáticos (promoções, desconto da regra e forma de
// pagamento) com interruptores individuais e ação para desligar/religar todos.
import { Percent } from 'lucide-react';

import { textoDoAjusteV1 } from '@modulos/pagamentos/publico/dominio';
import { reaisDeCentavos, ZERO, type Ajuste } from '@plataforma/dominio/dinheiro';
import { t } from '@plataforma/i18n/t';
import { classes } from '@plataforma/ui/componentes/classes';
import { ToggleSwitch } from '@plataforma/ui/componentes/ToggleSwitch';
import type { AjusteCalculadoV2 } from '../../../dominio/checkout/etapas';
import { reaisV1 } from './formato';
import css from './Fechamento.module.css';

interface Props {
  readonly descontoManual: Ajuste;
  readonly aoMudarManual: (valor: number) => void;
  readonly aoAlternarModoManual: () => void;
  readonly ajustes: readonly AjusteCalculadoV2[];
  readonly aoAlternarAutomatico: (chave: string) => void;
  readonly aoDefinirTodosAutomaticos: (ligados: boolean) => void;
  /** Há desconto na venda (no celular deitado, a linha some sem desconto). */
  readonly comDesconto: boolean;
  readonly travado: boolean;
}

const rotuloDoAjuste = (a: AjusteCalculadoV2): string =>
  a.tipo !== 'PROMOCAO' && a.config ? `${a.nome} (${textoDoAjusteV1(a.config)})` : a.nome;

export function BlocoDeDescontos({
  descontoManual,
  aoMudarManual,
  aoAlternarModoManual,
  ajustes,
  aoAlternarAutomatico,
  aoDefinirTodosAutomaticos,
  comDesconto,
  travado,
}: Props) {
  const emValor = descontoManual.modo === 'valor';
  const valor = emValor ? reaisDeCentavos(descontoManual.centavos) : descontoManual.bp / 100;
  const automaticos = ajustes.filter((a) => a.automatico);
  const algumLigado = automaticos.some((a) => !a.desligado);

  return (
    <>
      <div className={classes(css.linhaDoDesconto, !comDesconto && css.semDesconto)}>
        <span className={css.rotuloDoDesconto}>
          <Percent size={14} aria-hidden="true" /> {t('pdv.desconto.rotulo')}
        </span>
        <div className={css.controlesDoDesconto}>
          <button type="button" className={css.tipo} disabled={travado} onClick={aoAlternarModoManual}>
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
            onChange={(e) => aoMudarManual(Number(e.target.value))}
          />
        </div>
      </div>

      {automaticos.length > 0 && (
        <div className={classes(css.automaticos, !comDesconto && css.semDesconto)}>
          <div className={css.automaticosTopo}>
            <span className={css.automaticosTitulo}>{t('pdv.desconto.automaticos')}</span>
            <button
              type="button"
              className={css.acaoTodos}
              disabled={travado}
              onClick={() => aoDefinirTodosAutomaticos(!algumLigado)}
            >
              {algumLigado ? t('pdv.desconto.desligarTodos') : t('pdv.desconto.religarTodos')}
            </button>
          </div>
          {automaticos.map((a) => {
            const rotulo = rotuloDoAjuste(a);
            return (
              <div key={a.chave} className={classes(css.ajusteAutomatico, a.desligado && css.ajusteDesligado)}>
                <span className={css.ajusteEsquerda}>
                  <ToggleSwitch
                    ligado={!a.desligado}
                    aoMudar={() => aoAlternarAutomatico(a.chave)}
                    rotulo={rotulo}
                    desabilitado={travado}
                  />
                  <span className={css.ajusteNome}>{rotulo}</span>
                </span>
                <span className={css.ajusteValor}>{a.desligado ? reaisV1(ZERO) : `- ${reaisV1(a.valorCentavos)}`}</span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
