// O VersionGate (F4-T03.d; D-44, plano §5 "Versão mínima"): com rede e a versão do aparelho menor que
// `Sistema/app.versaoMinimaApp`, o app para e pede para atualizar, para nenhum tablet antigo gravar no formato velho
// depois de uma migração. Sem rede, sem o documento ou com erro na leitura, não bloqueia (a venda sem rede continua, A6).
// Desde a F15-T05.d (AF-64), "Atualizar agora" instala a versão publicada (`aplicarAtualizacao`): com o app instalado,
// recarregar a página trazia de novo a versão guardada no aparelho, e o bloqueio voltava.
import { type ReactNode, useEffect, useState } from 'react';

import { useConexao } from '../providers/conexao';
import { aplicarAtualizacao } from '../pwa';
import { type ConfiguracaoDoSistema, decidirVersao, type RepositorioDoSistema } from '@plataforma/aplicacao/sistema';
import { t } from '@plataforma/i18n/t';

import css from './Gates.module.css';

interface Props {
  readonly sistema: RepositorioDoSistema;
  /** A versão do build (`1.2.3+commit`). */
  readonly versaoDoApp: string;
  /** Traz a versão publicada e recarrega a página nela. */
  readonly atualizar?: () => void | Promise<void>;
  readonly children: ReactNode;
}

export function VersionGate({ sistema, versaoDoApp, atualizar = aplicarAtualizacao, children }: Props) {
  const { online } = useConexao();
  const [atualizando, setAtualizando] = useState(false);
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
    <div role="alert" className={css.versao}>
      <div className={css.versaoTitulo}>{t('shell.versao.titulo')}</div>
      <div className={css.versaoMensagem}>
        {t('shell.versao.mensagem', { atual: versaoDoApp, minima: configuracao?.versaoMinimaApp ?? '' })}
      </div>
      <button
        type="button"
        disabled={atualizando}
        onClick={() => {
          // Baixar a versão leva alguns segundos; no fim, a página recarrega.
          setAtualizando(true);
          void atualizar();
        }}
        className={css.primario}
      >
        {t(atualizando ? 'shell.versao.atualizando' : 'shell.versao.atualizar')}
      </button>
    </div>
  );
}
