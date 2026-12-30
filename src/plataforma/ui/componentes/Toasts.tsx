// Avisos rápidos (F5-T02.a; antes `components/Common/ToastContainer.jsx`): a lista de `avisos` (fachada `toast`), no
// topo da tela. Cada aviso é anunciado ao leitor de tela: o de erro como alerta, os outros como status.
import { useSyncExternalStore } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X, type LucideIcon } from 'lucide-react';

import { t } from '../../i18n/t';
import { avisos } from '../avisos/toast';
import type { TipoDeAviso } from '../avisos/toasts';
import css from './Toasts.module.css';

const ICONES: Readonly<Record<TipoDeAviso, LucideIcon>> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function Toasts() {
  const lista = useSyncExternalStore(avisos.assinar, avisos.lista);
  if (lista.length === 0) return null;

  return (
    <div className={css.lista}>
      {lista.map((aviso) => {
        const Icone = ICONES[aviso.type];
        return (
          <div
            key={aviso.id}
            role={aviso.type === 'error' ? 'alert' : 'status'}
            className={`${css.aviso} ${css[aviso.type]}`}
          >
            <div className={css.conteudo}>
              <Icone size={20} className={css.icone} />
              <span className={css.mensagem}>{aviso.message}</span>
            </div>
            <button
              type="button"
              className={css.fechar}
              onClick={() => avisos.remover(aviso.id)}
              title={t('comum.fechar')}
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
