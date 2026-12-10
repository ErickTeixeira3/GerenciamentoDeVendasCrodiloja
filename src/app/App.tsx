// O shell do app (F4-T02.d; antes `src/App.jsx`): conta, sessão, tema, carregamento, login e o destino da rota.
// A barra, as seções e os modais ficam no `layout/AppShell.tsx`.
import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import { toast } from '../components/Common/ToastContainer';
import { autenticacao } from './composicao.firebase';
import { useTema } from './providers/tema';
import { VersionGate } from './gates/VersionGate';
import { AppShell } from './layout/AppShell';
import { destinoDaRota, lerRota } from './rotas';
import { useSessaoDaConta } from './useSessaoDaConta';
import { TelaDeLogin } from '@modulos/equipe/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { MARCA } from '@plataforma/config/marca';
import { VERSAO_DO_APP, VERSAO_GRAVADA } from '@plataforma/config/versao';
import { t } from '@plataforma/i18n/t';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';

export default function App() {
  const [user, setUser] = useState<ContaLogada | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  // Sessão da conta na loja (F4-T01.a): conta, empresa, loja e permissões, aberta depois do login.
  const sessao = useSessaoDaConta(user);
  const rota = lerRota(useLocation().pathname);

  // Tema: claro por padrão, com opção para escuro (F4-T03.b: `TemaProvider`)
  const { tema: theme, alternar: toggleTheme } = useTema();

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

  // Se não estiver logado, exibe a tela de login
  if (!user || !sessao || !onde) {
    return (
      <TelaDeLogin
        entrar={(email, senha) => autenticacao().entrar(email, senha)}
        versao={VERSAO_DO_APP}
        marca={MARCA}
        tema={theme}
        alternarTema={toggleTheme}
      />
    );
  }

  return (
    <ProvedorDaSessao store={sessao.sessao}>
      <VersionGate sistema={sessao.sistema} versaoDoApp={VERSAO_GRAVADA}>
        <AppShell sessao={sessao} onde={onde} user={user} />
      </VersionGate>
    </ProvedorDaSessao>
  );
}
