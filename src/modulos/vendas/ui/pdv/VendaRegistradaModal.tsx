// "Venda Registrada!" (F5-T03.b2; antes `PDVView.jsx` 1790-1875; PDVVEN-27): a forma, as unidades e o total da venda
// gravada, e "Nova Venda (Próximo Cliente)". Sobre o `Modal`: foco no botão, ESC fecha; o clique no fundo, como antes,
// não fecha.
import { CheckCircle2 } from 'lucide-react';
import { useId } from 'react';

import { rotuloDaForma, type FormasDePagamento } from '@modulos/pagamentos/publico/dominio';
import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';
import { reaisV1 } from './carrinho/formato';
import type { VendaRegistrada } from './useVendaDoPdv';
import css from './VendaRegistradaModal.module.css';

interface Props {
  readonly venda: VendaRegistrada | null;
  readonly formas: FormasDePagamento;
  readonly pendenteDeEnvio?: boolean;
  readonly aoFechar: () => void;
}

export function VendaRegistradaModal({ venda, formas, pendenteDeEnvio = false, aoFechar }: Props) {
  const titulo = useId();
  return (
    <Modal
      aberto={venda !== null}
      aoFechar={aoFechar}
      rotuloPor={titulo}
      fecharNoFundo={false}
      classeDoFundo={css.fundo}
      classeDoPainel={css.painel}
    >
      {venda && (
        <>
          <div className={css.icone}>
            <CheckCircle2 size={44} aria-hidden="true" />
          </div>
          <div>
            <h2 id={titulo} className={css.titulo}>
              {t('pdv.registrada.titulo')}
            </h2>
            <p className={css.subtitulo}>{t('pdv.registrada.subtitulo')}</p>
            {pendenteDeEnvio && <span className={css.pendente}>{t('pdv.registrada.pendente')}</span>}
          </div>
          <div className={css.resumo}>
            <span className={css.forma}>
              {t('pdv.registrada.resumo', {
                forma: rotuloDaForma(venda.forma, formas).toUpperCase(),
                unidades: venda.unidades,
              })}
            </span>
            <span className={css.total}>{reaisV1(venda.totalCentavos)}</span>
          </div>
          <button type="button" className={css.nova} onClick={aoFechar}>
            {t('pdv.registrada.nova')}
          </button>
        </>
      )}
    </Modal>
  );
}
