// As telas do `EmpresaLojaGate` (F4-T06.a; plano §4.6): a escolha da loja (`/escolher`), "sem acesso" e a falha ao
// carregar as lojas da conta (e, desde a F4-T06.b, ao preparar o aparelho para a conta). Estilos inline e tokens, como o resto do shell até a F5.
import type { ReactNode } from 'react';

import type { LojaAcessivel } from '@plataforma/aplicacao/participacoes';
import { t } from '@plataforma/i18n/t';

const BOTAO = {
  padding: '12px 18px',
  borderRadius: '10px',
  border: '1px solid var(--border-strong)',
  background: 'var(--bg-surface-elevated)',
  color: 'var(--text-primary)',
  fontWeight: 600,
  cursor: 'pointer',
} as const;

function Moldura({ titulo, mensagem, children }: { titulo: string; mensagem: string; children: ReactNode }) {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '14px',
        padding: '24px',
        background: 'var(--bg-main)',
        color: 'var(--text-primary)',
        textAlign: 'center',
      }}
    >
      <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{titulo}</h1>
      <p style={{ margin: 0, maxWidth: '420px', color: 'var(--text-secondary)' }}>{mensagem}</p>
      {children}
    </main>
  );
}

export function TelaDeEscolha({
  lojas,
  escolher,
}: {
  lojas: readonly LojaAcessivel[];
  escolher: (loja: LojaAcessivel) => void;
}) {
  return (
    <Moldura titulo={t('shell.gate.escolher.titulo')} mensagem={t('shell.gate.escolher.mensagem')}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '260px' }}>
        {lojas.map((loja) => (
          <button key={`${loja.empresaId}/${loja.lojaId}`} type="button" style={BOTAO} onClick={() => escolher(loja)}>
            {t('shell.gate.loja', { empresa: loja.empresaId, loja: loja.lojaId })}
          </button>
        ))}
      </div>
    </Moldura>
  );
}

export function TelaSemAcesso({ email, sair }: { email: string; sair: () => void }) {
  return (
    <Moldura titulo={t('shell.gate.semAcesso.titulo')} mensagem={t('shell.gate.semAcesso.mensagem', { email })}>
      <button type="button" style={BOTAO} onClick={sair}>
        {t('shell.gate.sair')}
      </button>
    </Moldura>
  );
}

export function TelaDeFalha({
  tentar,
  sair,
  titulo = t('shell.gate.falha.titulo'),
  mensagem = t('shell.gate.falha.mensagem'),
}: {
  tentar: () => void;
  sair: () => void;
  titulo?: string;
  mensagem?: string;
}) {
  return (
    <Moldura titulo={titulo} mensagem={mensagem}>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button type="button" style={BOTAO} onClick={tentar}>
          {t('shell.gate.tentar')}
        </button>
        <button type="button" style={BOTAO} onClick={sair}>
          {t('shell.gate.sair')}
        </button>
      </div>
    </Moldura>
  );
}
