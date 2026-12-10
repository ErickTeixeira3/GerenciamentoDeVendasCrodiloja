// Contém o erro de uma seção (F4-T03.c): a seção que quebrou mostra um aviso com "Tentar de novo", e o resto do app
// (barra e outras seções) continua funcionando. Antes, um erro de render em qualquer tela deixava o app inteiro em
// branco. O erro vai para o console; a partir da F8, também para `ErrosApp`.
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { t } from '@plataforma/i18n/t';

interface Props {
  /** Nome da seção, para o aviso e o console. */
  readonly secao: string;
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
  }

  override render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div
        role="alert"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '24px',
          textAlign: 'center',
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
          {t('shell.erroNaSecao.titulo', { secao: this.props.secao })}
        </div>
        <div style={{ fontSize: '13px' }}>{t('shell.erroNaSecao.mensagem')}</div>
        <button
          type="button"
          onClick={() => this.setState({ erro: null })}
          style={{
            background: 'var(--primary)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            padding: '10px 18px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {t('shell.erroNaSecao.tentar')}
        </button>
      </div>
    );
  }
}
