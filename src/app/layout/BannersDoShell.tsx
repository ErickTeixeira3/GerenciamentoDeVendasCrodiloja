// Banners compactos do topo do shell (F9-T04 PWA, F9-T05 desvio de relógio e vendas recusadas).
import type { AvisoDaSituacao } from '@plataforma/assinatura/situacao';
import { t } from '@plataforma/i18n/t';
import css from './AppShell.module.css';

interface Props {
  readonly avisosDaSituacao: readonly AvisoDaSituacao[];
  readonly atualizacaoDisponivel: boolean;
  readonly aoAtualizarPwa: () => void;
  readonly relogioDesajustado: boolean;
  readonly rejeitadasCount: number;
  readonly aoRestaurarRejeitada: () => void;
  readonly aoDispensarRejeitada: () => void;
}

export function BannersDoShell({
  avisosDaSituacao,
  atualizacaoDisponivel,
  aoAtualizarPwa,
  relogioDesajustado,
  rejeitadasCount,
  aoRestaurarRejeitada,
  aoDispensarRejeitada,
}: Props) {
  return (
    <>
      {avisosDaSituacao.length > 0 && (
        <output className={css.avisoSituacao}>{avisosDaSituacao.map((a) => t(`shell.situacao.${a}`)).join(' ')}</output>
      )}
      {atualizacaoDisponivel && (
        <output className={css.bannerInfo}>
          <span>{t('shell.pwa.novaVersao')}</span>
          <button type="button" className={css.botaoBanner} onClick={aoAtualizarPwa}>
            {t('shell.pwa.atualizar')}
          </button>
        </output>
      )}
      {relogioDesajustado && (
        <div role="alert" className={css.avisoSituacao}>
          {t('shell.offline.relogioDesajustado')}
        </div>
      )}
      {rejeitadasCount > 0 && (
        <div role="alert" className={css.bannerErro}>
          <span>{t('shell.offline.rejeitadas', { n: rejeitadasCount })}</span>
          <div className={css.acoesBanner}>
            <button type="button" className={css.botaoBanner} onClick={aoRestaurarRejeitada}>
              {t('shell.offline.restaurar')}
            </button>
            <button type="button" className={css.botaoBannerSecundario} onClick={aoDispensarRejeitada}>
              {t('shell.offline.dispensar')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
