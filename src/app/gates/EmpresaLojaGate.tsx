// O EmpresaLojaGate (F4-T06.a; D-25, D-56, D-57; plano §4.6 e §4.7): depois do login, descobre as lojas em que a conta
// entra, decide em qual entrar (`entrada.ts`) e abre a sessão dela; ao trocar de loja ou de conta, descarta a anterior.
// Sem loja: "sem acesso". Com várias e sem uma lembrada: a escolha em `/escolher`. A sessão aberta vai para os filhos
// (desde a F5-T08, só para eles: a fachada das telas antigas saiu). Até a F6, toda conta da equipe tem só a loja principal.
// Desde a F12-T04 (AF-18), a sessão acompanha o membro: quem perde o acesso à loja sai dela, e as lojas são lidas de novo.
import { type ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';

import { acompanharMembro } from '../acompanharMembro';
import type { ComposicaoDaSessao, ComposicaoDoApp, EmpresaELoja } from '../composicao';
import { TelaDeCarregamento } from '../layout/TelaDeCarregamento';
import { CAMINHO_DA_ESCOLHA, caminhoDaSecao, destinoDaRota, lerRota, SECAO_INICIAL } from '../rotas';
import { useColecoesLigadas } from '../useColecoesLigadas';
import { decidirEntrada, lembrarLoja, lerLojaLembrada } from './entrada';
import { TelaDeEscolha, TelaDeFalha, TelaSemAcesso } from './TelasDoGate';
import type { ArmazenamentoLocal } from '@plataforma/aplicacao/armazenamentoLocal';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { LojaAcessivel } from '@plataforma/aplicacao/participacoes';
import { t } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';

interface Props {
  readonly conta: ContaLogada;
  readonly app: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja'>;
  /** O armazenamento do aparelho, para lembrar a última loja da conta. */
  readonly armazenamento: ArmazenamentoLocal;
  readonly sair: () => void;
  readonly children: (sessao: ComposicaoDaSessao, onde: EmpresaELoja) => ReactNode;
}

type Lojas =
  | { readonly estado: 'carregando' }
  | { readonly estado: 'falha' }
  | { readonly estado: 'pronto'; readonly lojas: readonly LojaAcessivel[] };

const chaveDa = (uid: string, loja: LojaAcessivel) => `${uid}/${loja.empresaId}/${loja.lojaId}`;

export function EmpresaLojaGate({ conta, app, armazenamento, sair, children }: Props) {
  const rota = lerRota(useLocation().pathname);
  const navegar = useNavigate();
  const [tentativa, setTentativa] = useState(0);
  const [recarregadoPara, setRecarregadoPara] = useState<string | null>(null);
  const [lojas, setLojas] = useState<{ readonly uid: string; readonly tentativa: number; readonly lojas: Lojas }>({
    uid: conta.uid,
    tentativa: 0,
    lojas: { estado: 'carregando' },
  });
  const [aberta, setAberta] = useState<{ readonly chave: string; readonly sessao: ComposicaoDaSessao } | null>(null);
  const [falhaAoAbrir, setFalhaAoAbrir] = useState<string | null>(null);

  // As lojas da conta, de novo a cada conta e a cada "Tentar de novo".
  useEffect(() => {
    let valendo = true;
    app.lojasDaConta(conta).then(
      (r) =>
        valendo &&
        setLojas({
          uid: conta.uid,
          tentativa,
          lojas: r.ok ? { estado: 'pronto', lojas: r.valor } : { estado: 'falha' },
        }),
      () => valendo && setLojas({ uid: conta.uid, tentativa, lojas: { estado: 'falha' } }),
    );
    return () => {
      valendo = false;
    };
  }, [app, conta, tentativa]);

  const daConta: Lojas =
    lojas.uid === conta.uid && lojas.tentativa === tentativa ? lojas.lojas : { estado: 'carregando' };
  const destinoAusente =
    daConta.estado === 'pronto' &&
    rota.tipo === 'loja' &&
    !daConta.lojas.some((l) => l.empresaId === rota.empresaId && l.lojaId === rota.lojaId)
      ? `${conta.uid}/${rota.empresaId}/${rota.lojaId}`
      : null;
  if (destinoAusente && recarregadoPara !== destinoAusente) {
    setRecarregadoPara(destinoAusente);
    setTentativa((n) => n + 1);
  }
  const entrada =
    daConta.estado === 'pronto' ? decidirEntrada(daConta.lojas, rota, lerLojaLembrada(armazenamento, conta.uid)) : null;
  const alvo = entrada?.tipo === 'entrar' ? entrada.loja : null;
  const chave = alvo ? chaveDa(conta.uid, alvo) : null;

  // Abre a sessão da loja escolhida; ao trocar de loja ou de conta (ou sair), descarta a anterior.
  useEffect(() => {
    if (!alvo || !chave) return;
    let valendo = true;
    app.entrarNaLoja(conta, alvo).then(
      (r) => {
        if (!valendo) return;
        if (!r.ok) {
          setFalhaAoAbrir(chave);
          return;
        }
        lembrarLoja(armazenamento, conta.uid, alvo);
        setAberta({ chave, sessao: r.valor });
      },
      () => valendo && setFalhaAoAbrir(chave),
    );
    return () => {
      valendo = false;
    };
    // `alvo` muda de identidade a cada render; a `chave` diz quando a loja mudou de fato.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, armazenamento, chave]);

  const sessao = aberta && aberta.chave === chave ? aberta.sessao : null;
  useColecoesLigadas(sessao);
  useEffect(() => {
    if (!sessao) return;
    return acompanharMembro(sessao, () => {
      toast.error(t('shell.gate.acessoPerdido'), 0);
      setAberta(null);
      setTentativa((n) => n + 1);
    });
  }, [sessao]);

  const tentarDeNovo = () => {
    setFalhaAoAbrir(null);
    setTentativa((n) => n + 1);
  };

  if (daConta.estado === 'falha' || (chave !== null && falhaAoAbrir === chave)) {
    return <TelaDeFalha tentar={tentarDeNovo} sair={sair} />;
  }
  if (!entrada) return <TelaDeCarregamento />;
  if (entrada.tipo === 'semAcesso') return <TelaSemAcesso email={conta.email ?? conta.uid} sair={sair} />;
  if (entrada.tipo === 'escolher') {
    if (rota.tipo !== 'escolher') return <Navigate to={CAMINHO_DA_ESCOLHA} replace />;
    return (
      <TelaDeEscolha
        lojas={daConta.estado === 'pronto' ? daConta.lojas : []}
        escolher={(loja) => {
          lembrarLoja(armazenamento, conta.uid, loja);
          void navegar(caminhoDaSecao(loja, SECAO_INICIAL));
        }}
      />
    );
  }
  if (!sessao) return <TelaDeCarregamento />;
  const destino = destinoDaRota(rota, true, entrada.loja);
  if (destino) return <Navigate to={destino} replace />;
  return children(sessao, entrada.loja);
}
