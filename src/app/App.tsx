// O shell do app (F4-T02.d; antes `src/App.jsx`): a conta, o login e, depois dele, o app da conta.
// Desde a F4-T06.a: sem conta, o login; com a conta, o `VersionGate` (antes da escolha da loja) e o `EmpresaLojaGate`,
// que abre a sessão da loja. Desde a F4-T06.b, antes deles, o aparelho é preparado para a conta. Desde a F4-T04, tudo
// o que vem depois do login fica em `AppDaConta.tsx`, carregado sob demanda: a abertura baixa só o login e o Auth.
import { type ComponentType, lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import ToastContainerJs from '../components/Common/ToastContainer';
import { autenticacao } from './autenticacao.firebase';
import { ErrorBoundary } from './gates/ErrorBoundary';
import { TelaDeCarregamento } from './layout/TelaDeCarregamento';
import { useTema } from './providers/tema';
import { comRecarga } from './recarga';
import { CAMINHO_DO_LOGIN, lerRota } from './rotas';
import { TelaDeLogin } from '@modulos/equipe/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { MARCA } from '@plataforma/config/marca';
import { VERSAO_DO_APP } from '@plataforma/config/versao';

// Os avisos (tela antiga, em JS), em todas as telas da conta (desde a F4-T06.b).
const ToastContainer = ToastContainerJs as ComponentType;

const AppDaConta = lazy(comRecarga(() => import('./AppDaConta').then((m) => ({ default: m.AppDaConta }))));

export default function App() {
  const [user, setUser] = useState<ContaLogada | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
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

  if (loadingAuth) return <TelaDeCarregamento />;

  // Sem conta: o login, em `/login`
  if (!user) {
    if (rota.tipo !== 'login') return <Navigate to={CAMINHO_DO_LOGIN} replace />;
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
    <>
      <ErrorBoundary secao={MARCA.nome}>
        <Suspense fallback={<TelaDeCarregamento />}>
          <AppDaConta user={user} />
        </Suspense>
      </ErrorBoundary>
      <ToastContainer />
    </>
  );
}
