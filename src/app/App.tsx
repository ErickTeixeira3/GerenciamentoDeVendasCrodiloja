// O shell do app (F4-T02.d; antes `src/App.jsx`): a conta, o login e, depois dele, o app da conta.
// Desde a F4-T06.a: sem conta, o login; com a conta, o `VersionGate` (antes da escolha da loja) e o `EmpresaLojaGate`,
// que abre a sessão da loja. Desde a F4-T06.b, antes deles, o aparelho é preparado para a conta. Desde a F4-T04, tudo
// o que vem depois do login fica em `AppDaConta.tsx`, carregado sob demanda: a abertura baixa só o login e o Auth.
// Desde a F15-T05.d (AF-67), o erro do shell vai para o `ErrosApp`, e a tela do convite também tem o `ErrorBoundary`.
import { Suspense, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';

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
import { telaSobDemanda } from '@plataforma/ui/carga/telaSobDemanda';
import { Toasts } from '@plataforma/ui/componentes/Toasts';

const carregarApp = comRecarga(() => import('./AppDaConta').then((m) => ({ default: m.AppDaConta })));
const carregarConvite = comRecarga(() => import('./TelaDeConviteRota').then((m) => ({ default: m.TelaDeConviteRota })));
const AppDaConta = telaSobDemanda(carregarApp);
const TelaDeConvite = telaSobDemanda(carregarConvite);

/** O erro que nenhuma seção conteve, no `ErrosApp` (F8-T08). A composição só é baixada aqui: o login continua leve. */
const registrarErroDoApp = (secao: string) => (erro: Error) =>
  void import('./composicao.firebase')
    .then(({ composicaoDoApp }) => composicaoDoApp().errosApp.registrar(erro, { contexto: { secao } }))
    .catch((causa: unknown) => console.warn('ErrosApp: não foi possível registrar o erro.', causa));

export default function App() {
  const [user, setUser] = useState<ContaLogada | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const rota = lerRota(useLocation().pathname);
  const navegar = useNavigate();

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

  // Rota de aceite de convite (F8-T11): funciona antes ou depois do login.
  if (rota.tipo === 'convite') {
    return (
      <ErrorBoundary secao={MARCA.nome} aoCapturar={registrarErroDoApp('convite')}>
        <Suspense fallback={<TelaDeCarregamento />}>
          <TelaDeConvite
            empresaId={rota.empresaId}
            conviteId={rota.conviteId}
            conta={user}
            aoConcluir={() => void navegar('/')}
            aoIrParaLogin={() => void navegar(CAMINHO_DO_LOGIN)}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  // Sem conta: o login, em `/login`
  if (!user) {
    if (rota.tipo !== 'login') return <Navigate to={CAMINHO_DO_LOGIN} replace />;
    const auth = autenticacao();
    return (
      <TelaDeLogin
        entrar={(email, senha) => auth.entrar(email, senha)}
        enviarRedefinicaoDeSenha={
          auth.enviarRedefinicaoDeSenha ? (email) => auth.enviarRedefinicaoDeSenha!(email) : undefined
        }
        versao={VERSAO_DO_APP}
        marca={MARCA}
        tema={theme}
        alternarTema={toggleTheme}
      />
    );
  }

  return (
    <>
      <ErrorBoundary secao={MARCA.nome} aoCapturar={registrarErroDoApp('app')}>
        <Suspense fallback={<TelaDeCarregamento />}>
          <AppDaConta user={user} />
        </Suspense>
      </ErrorBoundary>
      <Toasts />
    </>
  );
}
