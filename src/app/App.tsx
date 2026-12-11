// O shell do app (F4-T02.d; antes `src/App.jsx`): a conta, o login, a versão mínima e o gate da loja.
// Desde a F4-T06.a: sem conta, o login; com a conta, o `VersionGate` (antes da escolha da loja) e o `EmpresaLojaGate`,
// que abre a sessão da loja. Desde a F4-T06.b, antes deles, o aparelho é preparado para a conta (`prepararConta`):
// com outra conta antes, o cache local e as chaves dela são apagados. A saída fica em `sair.ts`. A barra, as seções e os modais ficam no `layout/AppShell.tsx`.
import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { autenticacao, composicaoDoApp, prepararConta } from './composicao.firebase';
import { EmpresaLojaGate } from './gates/EmpresaLojaGate';
import { TelaDeFalha } from './gates/TelasDoGate';
import { VersionGate } from './gates/VersionGate';
import { AppShell } from './layout/AppShell';
import { ToastContainer } from './layout/telasAntigas';
import { TelaDeCarregamento } from './layout/TelaDeCarregamento';
import { useTema } from './providers/tema';
import { CAMINHO_DO_LOGIN, lerRota } from './rotas';
import { sairComAviso } from './sair';
import { TelaDeLogin } from '@modulos/equipe/publico/ui';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { MARCA } from '@plataforma/config/marca';
import { VERSAO_DO_APP, VERSAO_GRAVADA } from '@plataforma/config/versao';
import type { ErroApp } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';

/** O aparelho preparado para a conta `uid` (F4-T06.b), ou o erro ao preparar. */
interface Preparo {
  readonly uid: string;
  readonly erro: ErroApp | null;
}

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

  // Prepara o aparelho para a conta que entrou, antes de qualquer leitura dela (F4-T06.b)
  const uid = user?.uid ?? null;
  const [preparo, setPreparo] = useState<Preparo | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    void prepararConta(uid).then((preparado) => {
      if (vivo) setPreparo({ uid, erro: preparado.ok ? null : preparado.erro });
    });
    return () => {
      vivo = false;
    };
  }, [uid, tentativa]);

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
      <ContaNoAparelho
        preparo={preparo?.uid === user.uid ? preparo : null}
        tentar={() => {
          setPreparo(null);
          setTentativa((n) => n + 1);
        }}
      >
        <Conta user={user} />
      </ContaNoAparelho>
      <ToastContainer />
    </>
  );
}

/** Até o aparelho ficar pronto para a conta, o carregamento; se falhar, o motivo, com "tentar de novo" e "sair". */
function ContaNoAparelho({
  preparo,
  tentar,
  children,
}: {
  preparo: Preparo | null;
  tentar: () => void;
  children: ReactNode;
}) {
  if (!preparo) return <TelaDeCarregamento />;
  if (preparo.erro) {
    return (
      <TelaDeFalha
        titulo={t('shell.aparelho.falha.titulo')}
        mensagem={mensagemDoErro(preparo.erro)}
        tentar={tentar}
        sair={() => void sairComAviso()}
      />
    );
  }
  return children;
}

/** A conta com o aparelho pronto: a versão mínima e o gate da loja. */
function Conta({ user }: { user: ContaLogada }) {
  const app = composicaoDoApp();
  return (
    <VersionGate sistema={app.sistema} versaoDoApp={VERSAO_GRAVADA}>
      <EmpresaLojaGate
        conta={user}
        app={app}
        armazenamento={app.adaptadores.armazenamento}
        sair={() => void sairComAviso()}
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
