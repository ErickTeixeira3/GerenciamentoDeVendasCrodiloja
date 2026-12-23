// A aba "1. Origem & Comissões" do formulário da regra (F5-T06.b; antes `RegraPrecoModal.jsx` 491-777; REGRA-11 e
// REGRA-12): a origem (fixa na edição), a comissão e o desconto padrão, cada um com o "% | R$" e o valor. Desde a
// F13-T04, as origens são as entidades.
import { Calendar, Percent, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';

import { t } from '@plataforma/i18n/t';
import { AdjustmentField } from '@plataforma/ui/componentes/AdjustmentField';
import type { ItemComNome } from '../regrasDaTela';
import type { AjusteDigitado } from './formularioDaRegra';
import type { QualAjuste, RegraForm } from './useRegraForm';
import css from './GeralDaRegra.module.css';

interface Props {
  readonly form: RegraForm;
  readonly editando: boolean;
  /** As origens da lista: todas na edição; só as sem regra numa nova. */
  readonly origens: readonly ItemComNome[];
}

function BlocoDeAjuste(props: {
  readonly qual: QualAjuste;
  readonly titulo: string;
  readonly icone: ReactNode;
  readonly ligar: string;
  readonly ajuste: AjusteDigitado;
  readonly form: RegraForm;
}) {
  const { qual, titulo, icone, ligar, ajuste, form } = props;
  return (
    <div className={css.bloco}>
      <div className={css.topoDoBloco}>
        <div className={css.tituloDoBloco}>
          {icone} {titulo}
        </div>
        <label className={css.ligar}>
          <input
            type="checkbox"
            className={css.caixa}
            checked={ajuste.ligado}
            onChange={(e) => form.ligarAjuste(qual, e.target.checked)}
          />
          <span>{ligar}</span>
        </label>
      </div>
      {ajuste.ligado && (
        <AdjustmentField
          variante="bloco"
          rotulo={titulo}
          rotulosDosTipos={{ pct: t('precos.regra.porcentagem'), val: t('precos.regra.valorFixo') }}
          tipo={ajuste.tipo}
          texto={ajuste.texto}
          aoTrocarTipo={(tipo) => form.trocarTipo(qual, tipo)}
          aoDigitar={(texto) => form.digitarAjuste(qual, texto)}
          placeholder={{ pct: t('precos.regra.exemploPct'), val: t('precos.regra.exemploVal') }}
          className={css.ajuste}
          classeDoCampo={css.valor}
        />
      )}
    </div>
  );
}

export function GeralDaRegra({ form, editando, origens }: Props) {
  const { formulario } = form;
  return (
    <div className={css.geral}>
      <div className={css.origem}>
        <label className={css.rotuloDaOrigem} htmlFor="regra-origem">
          <Calendar size={16} className={css.iconePrimario} /> {t('precos.regra.origem')}
        </label>
        {origens.length === 0 && !editando ? (
          <div className={css.aviso}>{t('precos.regra.todasComRegra')}</div>
        ) : (
          <select
            id="regra-origem"
            className={css.selecao}
            value={formulario.origemId}
            onChange={(e) => form.escolherOrigem(e.target.value)}
            disabled={editando}
          >
            <option value="">{t('precos.regra.selecioneOrigem')}</option>
            {origens.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome}
              </option>
            ))}
          </select>
        )}
        <span className={css.ajuda}>{t(editando ? 'precos.regra.origemFixa' : 'precos.regra.umaPorOrigem')}</span>
      </div>

      <BlocoDeAjuste
        qual="comissao"
        titulo={t('precos.regra.comissao')}
        icone={<TrendingUp size={16} className={css.iconePrimario} />}
        ligar={t('precos.regra.ativarComissao')}
        ajuste={formulario.comissao}
        form={form}
      />
      <BlocoDeAjuste
        qual="desconto"
        titulo={t('precos.regra.desconto')}
        icone={<Percent size={16} className={css.iconePrimario} />}
        ligar={t('precos.regra.ativarDesconto')}
        ajuste={formulario.desconto}
        form={form}
      />
    </div>
  );
}
