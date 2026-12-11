// A tela de carregamento (antes dentro de `App.tsx`; separada na F4-T06.a para o gate também usá-la), sem mudança
// visível: o logo e "Carregando Crodiloja...".
import { MARCA } from '@plataforma/config/marca';
import { t } from '@plataforma/i18n/t';

export function TelaDeCarregamento() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-main)',
        color: 'var(--text-secondary)',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-strong)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '10px',
            marginBottom: '14px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <img
            src={MARCA.logo}
            alt={MARCA.nome}
            className="crodiloja-logo"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          {t('shell.carregando', { sistema: MARCA.nome })}
        </div>
      </div>
    </div>
  );
}
