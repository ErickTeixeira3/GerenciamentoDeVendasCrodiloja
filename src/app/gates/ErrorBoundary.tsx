// Contém o erro de uma seção (F4-T03.c): a seção que quebrou mostra um aviso com "Tentar de novo", e o resto do app
// (barra e outras seções) continua funcionando. Antes, um erro de render em qualquer tela deixava o app inteiro em
// branco. O erro vai para o console; a partir da F8, também para `ErrosApp`. Desde a F15-T05.d (AF-67), o "Tentar de
// novo" baixa outra vez a tela que não carregou (`telaSobDemanda`).
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { t } from '@plataforma/i18n/t';
import { refazerCargasQueFalharam } from '@plataforma/ui/carga/telaSobDemanda';

import css from './Gates.module.css';

interface Props {
  /** Nome da seção, para o aviso e o console. */
  readonly secao: string;
  /** Callback opcional para enviar o erro ao diagnóstico (`ErrosApp`, F8-T08). */
  readonly aoCapturar?: (erro: Error, info: ErrorInfo) => void;
  readonly children: ReactNode;
}

interface Estado {
  readonly erro: Error | null;
}

export class ErrorBoundary extends Component<Props, Estado> {
  override state: Estado = { erro: null };

  static getDerivedStateFromError(erro: Error): Estado {
    return { erro };
  }

  override componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error(`Erro na seção ${this.props.secao}:`, erro, info.componentStack);
    this.props.aoCapturar?.(erro, info);
  }

  readonly #tentarDeNovo = () => {
    refazerCargasQueFalharam();
    this.setState({ erro: null });
  };

  override render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div role="alert" className={css.erro}>
        <div className={css.erroTitulo}>{t('shell.erroNaSecao.titulo', { secao: this.props.secao })}</div>
        <div className={css.erroMensagem}>{t('shell.erroNaSecao.mensagem')}</div>
        <button type="button" onClick={this.#tentarDeNovo} className={css.primario}>
          {t('shell.erroNaSecao.tentar')}
        </button>
      </div>
    );
  }
}
