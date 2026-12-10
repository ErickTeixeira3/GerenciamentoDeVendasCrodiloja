// O VersionGate (F4-T03.d; D-44, plano §5 "Versão mínima"): com rede e a versão do aparelho menor que
// `Sistema/app.versaoMinimaApp`, o app para e pede para atualizar, para nenhum tablet antigo gravar no formato velho
// depois de uma migração. Sem rede, sem o documento ou com erro na leitura, não bloqueia (a venda sem rede continua, A6).
import { type ReactNode, useEffect, useState } from 'react';

import { useConexao } from '../providers/conexao';
import { type ConfiguracaoDoSistema, decidirVersao, type RepositorioDoSistema } from '@plataforma/aplicacao/sistema';
import { t } from '@plataforma/i18n/t';

interface Props {
  readonly sistema: RepositorioDoSistema;
  /** A versão do build (`1.2.3+commit`). */
  readonly versaoDoApp: string;
  /** Recarrega a página (o Hosting serve o `index.html` sem cache e traz a versão nova). */
  readonly recarregar?: () => void;
  readonly children: ReactNode;
}

export function VersionGate({ sistema, versaoDoApp, recarregar = () => location.reload(), children }: Props) {
  const { online } = useConexao();
  const [configuracao, setConfiguracao] = useState<ConfiguracaoDoSistema | null>(null);

  useEffect(
    () =>
      sistema.ouvir(setConfiguracao, (erro) => {
        console.warn('VersionGate: sem a configuração do sistema; o app segue liberado.', erro);
        setConfiguracao(null);
      }),
    [sistema],
  );

  if (decidirVersao(versaoDoApp, configuracao, online) === 'liberado') return children;
  return (
    <div
      role="alert"
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        padding: '24px',
        textAlign: 'center',
        background: 'var(--bg-main)',
        color: 'var(--text-secondary)',
      }}
    >
      <div style={{ fontWeight: 700, fontSize: '18px', color: 'var(--text-primary)' }}>{t('shell.versao.titulo')}</div>
      <div style={{ fontSize: '14px', maxWidth: '420px' }}>
        {t('shell.versao.mensagem', { atual: versaoDoApp, minima: configuracao?.versaoMinimaApp ?? '' })}
      </div>
      <button
        type="button"
        onClick={recarregar}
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
        {t('shell.versao.atualizar')}
      </button>
    </div>
  );
}
