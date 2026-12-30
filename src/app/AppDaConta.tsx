// O app depois do login (F4-T04; antes dentro de `App.tsx`): o aparelho preparado para a conta (F4-T06.b), a versão
// mínima e o gate da loja. Carregado sob demanda: o login não baixa o Firestore, os gates nem o shell.
import { useEffect, useState, type ReactNode } from 'react';

import { composicaoDoApp, prepararConta } from './composicao.firebase';
import { EmpresaLojaGate } from './gates/EmpresaLojaGate';
import { TelaDeFalha } from './gates/TelasDoGate';
import { TermosGate } from './gates/TermosGate';
import { VersionGate } from './gates/VersionGate';
import { AppShell } from './layout/AppShell';
import { TelaDeCarregamento } from './layout/TelaDeCarregamento';
import { sairComAviso } from './sair';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { VERSAO_GRAVADA } from '@plataforma/config/versao';
import type { ErroApp } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { ProvedorDaSessao } from '@plataforma/ui/sessao/ProvedorDaSessao';

/** O aparelho preparado para a conta `uid` (F4-T06.b), ou o erro ao preparar. */
interface Preparo {
  readonly uid: string;
  readonly erro: ErroApp | null;
}

export function AppDaConta({ user }: { user: ContaLogada }) {
  // Prepara o aparelho para a conta que entrou, antes de qualquer leitura dela (F4-T06.b)
  const uid = user.uid;
  const [preparo, setPreparo] = useState<Preparo | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    let vivo = true;
    void prepararConta(uid).then((preparado) => {
      if (vivo) setPreparo({ uid, erro: preparado.ok ? null : preparado.erro });
    });
    return () => {
      vivo = false;
    };
  }, [uid, tentativa]);

  return (
    <ContaNoAparelho
      preparo={preparo?.uid === uid ? preparo : null}
      tentar={() => {
        setPreparo(null);
        setTentativa((n) => n + 1);
      }}
    >
      <Conta user={user} />
    </ContaNoAparelho>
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

/** A conta com o aparelho pronto: versão mínima, aceite de termos (F8-T13), captura de erros (F8-T08) e loja. */
function Conta({ user }: { user: ContaLogada }) {
  const app = composicaoDoApp();

  useEffect(() => {
    const aoErro = (e: ErrorEvent) =>
      void app.errosApp.registrar(e.error ?? e.message, { contexto: { tipo: 'window.error' } });
    const aoRejeicao = (e: PromiseRejectionEvent) =>
      void app.errosApp.registrar(e.reason, { contexto: { tipo: 'unhandledrejection' } });
    window.addEventListener('error', aoErro);
    window.addEventListener('unhandledrejection', aoRejeicao);
    return () => {
      window.removeEventListener('error', aoErro);
      window.removeEventListener('unhandledrejection', aoRejeicao);
    };
  }, [app]);

  return (
    <VersionGate sistema={app.sistema} versaoDoApp={VERSAO_GRAVADA}>
      <EmpresaLojaGate
        conta={user}
        app={app}
        armazenamento={app.adaptadores.armazenamento}
        usuario={app.usuario}
        admin={app.admin}
        sair={() => void sairComAviso()}
      >
        {(sessao, onde, trocarDeLoja) => (
          <TermosGate
            uid={user.uid}
            usuario={app.usuario}
            relogio={app.adaptadores.relogio}
            sair={() => void sairComAviso()}
          >
            <ProvedorDaSessao store={sessao.sessao}>
              <AppShell
                sessao={sessao}
                onde={onde}
                user={user}
                admin={app.admin}
                errosApp={app.errosApp}
                trocarDeLoja={trocarDeLoja}
              />
            </ProvedorDaSessao>
          </TermosGate>
        )}
      </EmpresaLojaGate>
    </VersionGate>
  );
}
