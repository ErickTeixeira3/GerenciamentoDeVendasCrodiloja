// Folha de baixo (F5-T02.c; a do carrinho no celular, MAPA `PDVView.jsx` 1674-1789), sobre o `Modal`: sobe do pé da
// tela com 85% da altura (até 750 px); o fundo acima dela, o X e o ESC fecham.
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

import { t } from '../../i18n/t';
import { classes } from './classes';
import { Modal } from './Modal';
import css from './BottomSheet.module.css';

export interface BottomSheetProps {
  readonly aberta: boolean;
  readonly aoFechar: () => void;
  readonly rotulo: string;
  readonly className?: string | undefined;
  readonly children: ReactNode;
}

export function BottomSheet({ aberta, aoFechar, rotulo, className, children }: BottomSheetProps) {
  return (
    <Modal
      aberto={aberta}
      aoFechar={aoFechar}
      rotulo={rotulo}
      classeDoFundo={css.fundo}
      classeDoPainel={classes(css.folha, className)}
    >
      <button type="button" className={css.fechar} aria-label={t('comum.fechar')} onClick={aoFechar}>
        <X size={18} aria-hidden="true" />
      </button>
      {children}
    </Modal>
  );
}
