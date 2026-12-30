// O cartão de uma forma de pagamento (F5-T06.d; antes `FormasPagamentoConfig.jsx` 135-352; REGRA-30 e REGRA-31): a
// taxa (custo) e o desconto (promoção), cada um ligável, com o "% | R$" e o valor. A cor vem da forma (um token).
// Desde a F13-T04, o que se edita é o `FormaDigitada` (`formularioDasFormas.ts`).
import { Banknote, CreditCard, QrCode, type LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';

import { t } from '@plataforma/i18n/t';
import { AdjustmentField } from '@plataforma/ui/componentes/AdjustmentField';
import { classes } from '@plataforma/ui/componentes/classes';
import type { FormaDePagamento } from '../../dominio/formas';
import type { AjusteDigitadoDaForma, FormaDigitada } from './formularioDasFormas';
import { valorDigitado, type QualAjusteDaForma } from './useConfigDasFormas';
import css from './CartaoDaForma.module.css';

const ICONES: Readonly<Record<string, LucideIcon>> = { pix: QrCode, dinheiro: Banknote };

interface Props {
  readonly id: string;
  readonly forma: FormaDePagamento;
  readonly config: FormaDigitada;
  readonly aoMudar: (qual: QualAjusteDaForma, mudanca: Partial<AjusteDigitadoDaForma>) => void;
}

const SECOES: ReadonlyArray<{
  readonly qual: QualAjusteDaForma;
  readonly titulo: string;
  readonly ligado: string;
  readonly desligado: string;
}> = [
  { qual: 'taxa', titulo: 'pagamentos.taxa', ligado: 'pagamentos.taxaAtiva', desligado: 'pagamentos.taxaInativa' },
  {
    qual: 'desconto',
    titulo: 'pagamentos.desconto',
    ligado: 'pagamentos.descontoAtivo',
    desligado: 'pagamentos.descontoInativo',
  },
];

export function CartaoDaForma({ id, forma, config, aoMudar }: Props) {
  const Icone = ICONES[id] ?? CreditCard;
  const algumLigado = config.taxa.ativo || config.desconto.ativo;
  return (
    <div
      className={classes(css.cartao, algumLigado && css.ligado)}
      style={{ '--cor-da-forma': forma.cor } as CSSProperties}
    >
      <div className={css.topo}>
        <div className={css.icone}>
          <Icone size={20} />
        </div>
        <h3 className={css.nome}>{forma.rotuloCompleto}</h3>
      </div>

      {SECOES.map(({ qual, titulo, ligado, desligado }) => {
        const ajuste = config[qual];
        const { ativo } = ajuste;
        const rotulo = `${t(titulo)} – ${forma.rotuloCompleto}`;
        return (
          <div key={qual} className={classes(css.secao, ativo && css.secaoLigada, css[qual])}>
            <div className={css.topoDaSecao}>
              <span className={css.titulo}>{t(titulo)}</span>
              <label className={css.ligar}>
                <input
                  type="checkbox"
                  className={css.caixa}
                  aria-label={t('pagamentos.ligar', { ajuste: rotulo })}
                  checked={ativo}
                  onChange={() => aoMudar(qual, { ativo: !ativo })}
                />
                <span className={css.estado}>{t(ativo ? ligado : desligado)}</span>
              </label>
            </div>
            <AdjustmentField
              variante="separada"
              rotulo={rotulo}
              valorSemMascara
              tipo={ajuste.tipo}
              texto={ajuste.valor ? String(ajuste.valor) : ''}
              aoTrocarTipo={(tipo) => aoMudar(qual, { tipo })}
              aoDigitar={(texto) => aoMudar(qual, { valor: valorDigitado(texto) })}
              corAtiva={qual === 'taxa' ? 'var(--cor-forte-da-forma)' : 'var(--cor-sucesso)'}
              desabilitado={!ativo}
              placeholder={{ pct: '0', val: '0' }}
              className={classes(css.ajuste, !ativo && css.inativo)}
              classeDoCampo={css.valor}
            />
          </div>
        );
      })}
    </div>
  );
}
