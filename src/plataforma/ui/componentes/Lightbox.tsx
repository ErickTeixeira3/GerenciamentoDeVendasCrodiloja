// Foto ampliada (F5-T02.c): a única, no lugar das duas cópias do PDV e de Produtos (MAPA `PDVView.jsx` 101-112 e
// 1876-1979, `ProdutosManager.jsx` 3770-3875), sobre o `Modal`: ESC empilhado, clique no fundo e o X fecham, e o foco
// volta à foto que a abriu. O visual é o de hoje.
import { X } from 'lucide-react';

import { t } from '../../i18n/t';
import { Modal } from './Modal';
import css from './Lightbox.module.css';

export interface FotoAmpliada {
  readonly url: string;
  readonly nome: string;
}

export interface LightboxProps {
  /** A foto aberta; `null`, fechada. */
  readonly foto: FotoAmpliada | null;
  readonly aoFechar: () => void;
}

export function Lightbox({ foto, aoFechar }: LightboxProps) {
  return (
    <Modal
      aberto={foto !== null}
      aoFechar={aoFechar}
      rotulo={foto?.nome}
      classeDoFundo={css.fundo}
      classeDoPainel={css.painel}
    >
      {foto && (
        <>
          <div className={css.cabecalho}>
            <span className={css.nome} title={foto.nome}>
              {foto.nome}
            </span>
            <button type="button" className={css.fechar} aria-label={t('comum.fechar')} onClick={aoFechar}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className={css.area}>
            <img src={foto.url} alt={foto.nome} className={css.imagem} />
          </div>
        </>
      )}
    </Modal>
  );
}
