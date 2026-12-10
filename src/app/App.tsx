// O shell do app (F4-T02.d; antes `src/App.jsx`): conta, sessão, tema, carregamento, login e o destino da rota.
// A barra, as seções e os modais ficam no `layout/AppShell.tsx`.
import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import LoginScreen from '../components/Auth/LoginScreen';
import { toast } from '../components/Common/ToastContainer';
import { autenticacao } from './composicao.firebase';
import { AppShell } from './layout/AppShell';
import { destinoDaRota, lerRota } from './rotas';
import { useSessaoDaConta } from './useSessaoDaConta';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';

type Tema = 'light' | 'dark';

export default function App() {
  const [user, setUser] = useState<ContaLogada | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  // Sessão da conta na loja (F4-T01.a): conta, empresa, loja e permissões, aberta depois do login.
  const sessao = useSessaoDaConta(user);
  const rota = lerRota(useLocation().pathname);

  // Tema: Claro por padrão, com opção para Escuro
  const [theme, setTheme] = useState<Tema>(() =>
    localStorage.getItem('crodiloja_theme') === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('crodiloja_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Monitora o estado de autenticação
  useEffect(() => {
    const unsubscribe = autenticacao().observarConta((conta) => {
      setUser(conta);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // Um listener por coleção, com a sessão aberta (F4-T01.c)
  useEffect(() => {
    if (!sessao) return;
    // M8 (F1-T08): erro de listener vira um aviso fixo na tela, um por tipo de erro na sessão.
    const errosAvisados = new Set<string>();
    const desligar = sessao.ligarColecoes((nome, error) => {
      const codigo = (error as { code?: string } | null)?.code || 'erro-desconhecido';
      if (errosAvisados.has(codigo)) return;
      errosAvisados.add(codigo);
      toast.error(
        `Falha ao sincronizar os dados (${nome}: ${codigo}). Os dados na tela podem estar incompletos ou desatualizados. Recarregue a página; se o aviso continuar, fale com o administrador.`,
        0,
      );
    });
    return () => {
      desligar();
    };
  }, [sessao]);

  // A rota (F4-T02): sem conta, o login; com a sessão, a seção pedida na loja da sessão.
  const onde = sessao ? { empresaId: sessao.contexto.empresaId, lojaId: sessao.contexto.lojaId } : null;
  const destino = loadingAuth || (user && !sessao) ? null : destinoDaRota(rota, Boolean(user), onde);
  if (destino) return <Navigate to={destino} replace />;

  // Carregamento inicial da autenticação e da sessão
  if (loadingAuth || (user && !sessao)) {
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
              src="/logoCrodiloja.svg"
              alt="Crodiloja"
              className="crodiloja-logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Carregando Crodiloja...</div>
        </div>
      </div>
    );
  }

  // Se não estiver logado, exibe a tela de login
  if (!user || !sessao || !onde) {
    return <LoginScreen theme={theme} toggleTheme={toggleTheme} />;
  }

  return (
    <ProvedorDaSessao store={sessao.sessao}>
      <AppShell sessao={sessao} onde={onde} user={user} theme={theme} toggleTheme={toggleTheme} />
    </ProvedorDaSessao>
  );
}
