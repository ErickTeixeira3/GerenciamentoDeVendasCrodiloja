// A tela de login (F4-T05.b; antes `src/components/Auth/LoginScreen.jsx`, sem mudança visível; SHELL-20 a SHELL-26).
// No módulo `equipe` (só a interface por ora): recebe por props a entrada pela porta do Auth, a versão e o tema, porque
// a `ui` de um módulo não importa o `app/` nem a configuração (plano §4.3). CSS Modules desde a F5-T02.d; o botão de
// mostrar a senha ganhou nome e estado, e o erro é anunciado (`role="alert"`).
import { AlertCircle, Eye, EyeOff, Lock, LogIn, Mail, Moon, Sun } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { Result } from '@plataforma/dominio/erros';
import { mensagemDoLogin } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';

import css from './TelaDeLogin.module.css';

interface Props {
  readonly entrar: (email: string, senha: string) => Promise<Result<ContaLogada>>;
  readonly enviarRedefinicaoDeSenha?: ((email: string) => Promise<Result<void>>) | undefined;
  /** O rótulo da versão do app (SHELL-27). */
  readonly versao: string;
  readonly tema: 'light' | 'dark';
  readonly alternarTema: () => void;
  /** Nome, descrição e logo do sistema (`plataforma/config/marca.ts`, D-66). */
  readonly marca: { readonly nome: string; readonly descricao: string; readonly logo: string };
}

export function TelaDeLogin({
  entrar,
  enviarRedefinicaoDeSenha,
  versao,
  tema: theme,
  alternarTema: toggleTheme,
  marca,
}: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleReset = async () => {
    if (!enviarRedefinicaoDeSenha) return;
    const limpo = email.trim();
    if (!limpo) {
      setErrorMsg(t('login.esqueciInformeEmail'));
      setInfoMsg('');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const r = await enviarRedefinicaoDeSenha(limpo);
      if (r.ok) setInfoMsg(t('login.redefinicaoEnviada', { email: limpo }));
      else setErrorMsg(mensagemDoLogin(r.erro));
    } finally {
      setLoading(false);
    }
  };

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
    <main className={css.tela}>
      {/* Botão de Alternar Modo Claro / Escuro na Tela de Login */}
      <button
        type="button"
        onClick={toggleTheme}
        title={theme === 'dark' ? t('shell.tema.paraClaro') : t('shell.tema.paraEscuro')}
        aria-label={theme === 'dark' ? t('shell.tema.paraClaro') : t('shell.tema.paraEscuro')}
        className={css.tema}
      >
        {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      </button>

      <div className={css.cartao}>
        {/* Logo e Cabeçalho */}
        <div className={css.cabecalho}>
          <div className={css.logo}>
            <img src={marca.logo} alt={marca.nome} width={54} height={54} className={`crodiloja-logo ${css.imagem}`} />
          </div>
          <h1 className={css.nome}>{marca.nome}</h1>
          <p className={css.descricao}>{marca.descricao}</p>
        </div>

        {/* Mensagem de Erro / Info */}
        {errorMsg && (
          <div role="alert" className={css.erro}>
            <AlertCircle size={16} className={css.erroIcone} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
        {infoMsg && (
          <output className={css.aviso}>
            <span>{infoMsg}</span>
          </output>
        )}

        {/* Formulário de Login */}
        <form onSubmit={(e) => void handleLogin(e)} className={css.formulario}>
          <Field rotulo={t('login.email')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <div className={css.campo}>
                <Mail size={18} className={css.iconeDoCampo} />
                <input
                  {...campo}
                  type="email"
                  autoComplete="username"
                  required
                  placeholder={t('login.emailExemplo')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={css.entrada}
                />
              </div>
            )}
          </Field>

          <Field rotulo={t('login.senha')} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <div className={css.campo}>
                <Lock size={18} className={css.iconeDoCampo} />
                <input
                  {...campo}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${css.entrada} ${css.entradaComBotao}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t('login.ocultarSenha') : t('login.mostrarSenha')}
                  aria-pressed={showPassword}
                  className={css.verSenha}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            )}
          </Field>

          <button type="submit" disabled={loading} className={css.entrar}>
            {loading ? (
              <span>{t('login.entrando')}</span>
            ) : (
              <>
                <LogIn size={18} aria-hidden="true" />
                <span>{t('login.entrar')}</span>
              </>
            )}
          </button>
          {enviarRedefinicaoDeSenha && (
            <button type="button" disabled={loading} onClick={() => void handleReset()} className={css.esqueci}>
              {t('login.esqueciSenha')}
            </button>
          )}
        </form>
        <p className="versao-do-app versao-do-app--login">{versao}</p>
      </div>
    </main>
  );
}
