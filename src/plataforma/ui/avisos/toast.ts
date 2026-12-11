// A fachada `toast` (F5-T02.a; antes em `components/Common/ToastContainer.jsx`, F4-T03.b): uma lista de avisos para o
// app todo, mostrada pelo componente `Toasts`. As durações padrão são as de hoje.
import { criarAvisos, type TipoDeAviso } from './toasts';

export const avisos = criarAvisos();

export const toast = {
  show: (message: string, type: TipoDeAviso = 'info', duration = 4000) => avisos.mostrar(message, type, duration),
  success: (message: string, duration = 3500) => toast.show(message, 'success', duration),
  error: (message: string, duration = 4500) => toast.show(message, 'error', duration),
  warning: (message: string, duration = 4000) => toast.show(message, 'warning', duration),
  info: (message: string, duration = 3500) => toast.show(message, 'info', duration),
};
