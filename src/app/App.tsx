// O shell do app (F4-T02.d; antes `src/App.jsx`): a conta, o login, a versão mínima e o gate da loja.
// Desde a F4-T06.a: sem conta, o login; com a conta, o `VersionGate` (antes da escolha da loja) e o `EmpresaLojaGate`,
// que abre a sessão da loja. A barra, as seções e os modais ficam no `layout/AppShell.tsx`.
import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import { autenticacao, composicaoDoApp } from './composicao.firebase';
import { EmpresaLojaGate } from './gates/EmpresaLojaGate';
import { VersionGate } from './gates/VersionGate';
import { AppShell } from './layout/AppShell';
import { TelaDeCarregamento } from './layout/TelaDeCarregamento';
import { useTema } from './providers/tema';
import { CAMINHO_DO_LOGIN, lerRota } from './rotas';
import { TelaDeLogin } from '@modulos/equipe/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { MARCA } from '@plataforma/config/marca';
import { VERSAO_DO_APP, VERSAO_GRAVADA } from '@plataforma/config/versao';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';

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

  const app = composicaoDoApp();
  return (
    <VersionGate sistema={app.sistema} versaoDoApp={VERSAO_GRAVADA}>
      <EmpresaLojaGate
        conta={user}
        app={app}
        armazenamento={app.adaptadores.armazenamento}
        sair={() => void autenticacao().sair()}
      >
        {(sessao, onde) => (
          <ProvedorDaSessao store={sessao.sessao}>
            <AppShell sessao={sessao} onde={onde} user={user} />
          </ProvedorDaSessao>
        )}
      </EmpresaLojaGate>
    </VersionGate>
  );
}
