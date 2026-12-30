// Diálogo de confirmação (F5-T02.a; antes `components/Common/ConfirmModal.jsx`): mostra o pedido atual da fila (M20),
// sobre o `Modal` (foco preso, ESC empilhado e foco devolvido). ESC, o X, "Cancelar" e o fundo respondem `false`;
// o botão de confirmar recebe o foco ao abrir, como o `autoFocus` de antes.
import { useId, useRef, useSyncExternalStore } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

import { t } from '../../i18n/t';
import { filaDeConfirmacao } from '../confirmacao/confirmar';
import { Modal } from './Modal';
import css from './ConfirmDialog.module.css';

export function ConfirmDialog() {
  const pedido = useSyncExternalStore(filaDeConfirmacao.assinar, filaDeConfirmacao.atual);
  const confirmar = useRef<HTMLButtonElement>(null);
  const id = useId();
  const dialogo = pedido?.dados;
  const cancelar = () => filaDeConfirmacao.responder(false);
  const tom = dialogo?.danger ? css.perigo : css.pergunta;

  return (
    <Modal
      key={pedido?.id}
      aberto={Boolean(dialogo)}
      aoFechar={cancelar}
      rotuloPor={`${id}-titulo`}
      descricaoPor={`${id}-mensagem`}
      classeDoFundo={css.fundo}
      classeDoPainel={css.painel}
      focoInicial={confirmar}
    >
      {dialogo && (
        <>
          <div className={css.cabecalho}>
            <div className={css.titulo}>
              <div className={`${css.icone} ${tom}`}>
                {dialogo.danger ? <AlertTriangle size={22} /> : <HelpCircle size={22} />}
              </div>
              <h3 id={`${id}-titulo`}>{dialogo.title}</h3>
            </div>
            <button type="button" className={css.fechar} onClick={cancelar} aria-label={t('comum.fechar')}>
              <X size={18} />
            </button>
          </div>
          <p id={`${id}-mensagem`} className={css.mensagem}>
            {dialogo.message}
          </p>
          <div className={css.acoes}>
            <button type="button" className={css.cancelar} onClick={cancelar}>
              {dialogo.cancelText}
            </button>
            <button
              ref={confirmar}
              type="button"
              className={`${css.confirmar} ${tom}`}
              onClick={() => filaDeConfirmacao.responder(true)}
            >
              {dialogo.confirmText}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
