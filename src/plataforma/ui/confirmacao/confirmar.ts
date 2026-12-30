// A fachada `confirmDialog` (F5-T02.a; antes em `components/Common/ConfirmModal.jsx`, F4-T03.a): os pedidos entram
// numa fila (M20), e o `ConfirmDialog` mostra um de cada vez. Os textos padrão são os de hoje.
import { t } from '../../i18n/t';
import { criarFilaDeConfirmacao } from './fila';

export interface PedidoDeConfirmacao {
  readonly title: string;
  readonly message: string;
  readonly confirmText: string;
  readonly cancelText: string;
  readonly danger: boolean;
}

export interface OpcoesDeConfirmacao {
  readonly title?: string;
  readonly message?: string;
  readonly confirmText?: string;
  readonly cancelText?: string;
  /** Padrão: `true` (vermelho). */
  readonly danger?: boolean;
}

export const filaDeConfirmacao = criarFilaDeConfirmacao<PedidoDeConfirmacao>();

/** Pede uma confirmação; resolve com a resposta (sem o diálogo montado, `false` na hora). */
export function confirmDialog(opcoes: OpcoesDeConfirmacao): Promise<boolean> {
  if (!filaDeConfirmacao.temDialogo()) console.warn('ConfirmDialog não está montado.');
  return filaDeConfirmacao.pedir({
    title: opcoes.title || t('comum.confirmacao.titulo'),
    message: opcoes.message || t('comum.confirmacao.mensagem'),
    confirmText: opcoes.confirmText || t('comum.confirmacao.confirmar'),
    cancelText: opcoes.cancelText || t('comum.confirmacao.cancelar'),
    danger: opcoes.danger !== false,
  });
}
