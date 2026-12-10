// A tela de login (F4-T05.b; antes `src/components/Auth/LoginScreen.jsx`, sem mudança visível; SHELL-20 a SHELL-26).
// No módulo `equipe` (só a interface por ora): recebe por props a entrada pela porta do Auth, a versão e o tema, porque
// a `ui` de um módulo não importa o `app/` nem a configuração (plano §4.3).
import { AlertCircle, Eye, EyeOff, Lock, LogIn, Mail, Moon, Sun } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { Result } from '@plataforma/dominio/erros';
import { mensagemDoLogin } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';

interface Props {
  readonly entrar: (email: string, senha: string) => Promise<Result<ContaLogada>>;
  /** O rótulo da versão do app (SHELL-27). */
  readonly versao: string;
  readonly tema: 'light' | 'dark';
  readonly alternarTema: () => void;
  /** Nome, descrição e logo do sistema (`plataforma/config/marca.ts`, D-66). */
  readonly marca: { readonly nome: string; readonly descricao: string; readonly logo: string };
}

export function TelaDeLogin({ entrar, versao, tema: theme, alternarTema: toggleTheme, marca }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg(t('login.preencha'));
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      // F3-T05: pela porta do Auth; as mensagens são as de hoje (SHELL-24).
      const r = await entrar(email.trim(), password);
      if (!r.ok) {
        console.error('Erro no login:', r.erro.causa ?? r.erro);
        setErrorMsg(mensagemDoLogin(r.erro));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: 'radial-gradient(circle at 50% 20%, var(--bg-surface-elevated) 0%, var(--bg-main) 80%)',
        position: 'relative',
      }}
    >
      {/* Botão de Alternar Modo Claro / Escuro na Tela de Login */}
      <button
        onClick={toggleTheme}
        title={theme === 'dark' ? t('shell.tema.paraClaro') : t('shell.tema.paraEscuro')}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          background: 'var(--bg-surface-elevated)',
          color: theme === 'dark' ? '#f59e0b' : 'var(--primary)',
          border: '1px solid var(--border-strong)',
          width: '40px',
          height: '40px',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          background: 'var(--bg-surface)',
          borderRadius: '24px',
          border: '1px solid var(--border-strong)',
          padding: '36px 28px',
          boxShadow: 'var(--shadow-lg)',
        }}
        className="animate-fade-in"
      >
        {/* Logo e Cabeçalho */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '20px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-strong)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px',
              boxShadow: 'var(--shadow-md)',
              marginBottom: '16px',
            }}
          >
            <img
              src={marca.logo}
              alt={marca.nome}
              className="crodiloja-logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{marca.nome}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>{marca.descricao}</p>
        </div>

        {/* Mensagem de Erro */}
        {errorMsg && (
          <div
            style={{
              background: 'var(--danger-light)',
              border: '1px solid var(--danger)',
              color: 'var(--danger)',
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '20px',
            }}
          >
            <AlertCircle size={16} color="var(--danger)" style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Formulário de Login */}
        <form onSubmit={(e) => void handleLogin(e)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              htmlFor="login-email"
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              {t('login.email')}
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px' }} />
              <input
                id="login-email"
                type="email"
                required
                placeholder={t('login.emailExemplo')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  paddingLeft: '38px',
                  height: '46px',
                  borderRadius: 'var(--radius-md)',
                }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-senha"
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                display: 'block',
                marginBottom: '6px',
              }}
            >
              {t('login.senha')}
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '12px' }} />
              <input
                id="login-senha"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  paddingLeft: '38px',
                  paddingRight: '40px',
                  height: '46px',
                  borderRadius: 'var(--radius-md)',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '4px',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
              color: '#fff',
              padding: '14px',
              borderRadius: 'var(--radius-md)',
              fontWeight: 800,
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '8px',
              boxShadow: '0 4px 16px rgba(56, 189, 248, 0.4)',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <span>{t('login.entrando')}</span>
            ) : (
              <>
                <LogIn size={18} />
                <span>{t('login.entrar')}</span>
              </>
            )}
          </button>
        </form>
        <p className="versao-do-app versao-do-app--login">{versao}</p>
      </div>
    </div>
  );
}
