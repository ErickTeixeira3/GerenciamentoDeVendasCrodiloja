// O EmpresaLojaGate (F4-T06.a; D-25, D-56, D-57; plano §4.6 e §4.7): depois do login, descobre as lojas em que a conta
// entra, decide em qual entrar (`entrada.ts`) e abre a sessão dela; ao trocar de loja ou de conta, descarta a anterior.
// Sem loja: "sem acesso". Com várias e sem uma lembrada: a escolha em `/escolher`. A sessão aberta vai para os filhos
// (desde a F5-T08, só para eles: a fachada das telas antigas saiu). Até a F6, toda conta da equipe tem só a loja principal.
// Desde a F12-T04 (AF-18), a sessão acompanha o membro: quem perde o acesso à loja sai dela, e as lojas são lidas de novo.
// Desde a F12-T06 (AF-20, AF-21; D-71): a última loja vem de `Usuarios/{uid}.ultimoContexto` (§4.6, passo 3); a falha
// diz o motivo e separa "sem acesso" de "não deu para ler"; o admin informa o motivo antes de abrir uma empresa de cliente.
// Desde a F15-T05.d: a sessão acompanha também a situação da empresa e da loja (AF-66), e quem tem mais de uma loja
// troca de loja pelo app (`trocarDeLoja`, AF-70).
import { type ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';

import { acompanharMembro } from '../acompanharMembro';
import { MOTIVO_NECESSARIO } from '../acessosDaPlataforma';
import type { ComposicaoDaSessao, ComposicaoDoApp, EmpresaELoja } from '../composicao';
import { TelaDeCarregamento } from '../layout/TelaDeCarregamento';
import { CAMINHO_DA_ESCOLHA, caminhoDaSecao, destinoDaRota, lerRota, SECAO_INICIAL } from '../rotas';
import { useColecoesLigadas } from '../useColecoesLigadas';
import { decidirEntrada, lembrarLoja, lerLojaLembrada } from './entrada';
import { TelaDeEscolha, TelaDeFalha, TelaDoMotivo, TelaSemAcesso } from './TelasDoGate';
import type { RepositorioDoAdmin } from '@modulos/admin/publico/aplicacao';
import type { ArmazenamentoLocal } from '@plataforma/aplicacao/armazenamentoLocal';
import type { ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { LojaAcessivel } from '@plataforma/aplicacao/participacoes';
import type { RepositorioDeUsuario } from '@plataforma/aplicacao/usuario';
import { ehErroApp, type ErroApp } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t, temTexto } from '@plataforma/i18n/t';
import { toast } from '@plataforma/ui/avisos/toast';

interface Props {
  readonly conta: ContaLogada;
  readonly app: Pick<ComposicaoDoApp, 'lojasDaConta' | 'entrarNaLoja' | 'nomesDasLojas' | 'acompanharSituacao'>;
  /** O armazenamento do aparelho: a última loja, quando `Usuarios/{uid}` não a tem (sem rede, por exemplo). */
  readonly armazenamento: ArmazenamentoLocal;
  /** O perfil da conta, com a última loja (`ultimoContexto`). */
  readonly usuario?: Pick<RepositorioDeUsuario, 'lerPerfil'>;
  /** O registro do acesso da plataforma, para o admin informar o motivo (D-71). */
  readonly admin?: Pick<RepositorioDoAdmin, 'registrarAcessoDaPlataforma'>;
  readonly sair: () => void;
  /** `trocarDeLoja` leva à escolha; só vem para a conta com mais de uma loja. */
  readonly children: (sessao: ComposicaoDaSessao, onde: EmpresaELoja, trocarDeLoja?: () => void) => ReactNode;
}

type Lojas =
  | { readonly estado: 'carregando' }
  | { readonly estado: 'falha'; readonly erro: unknown }
  | { readonly estado: 'pronto'; readonly lojas: readonly LojaAcessivel[]; readonly lembrada: LojaAcessivel | null };

const chaveDa = (uid: string, loja: LojaAcessivel) => `${uid}/${loja.empresaId}/${loja.lojaId}`;
const mesma = (a: LojaAcessivel, b: LojaAcessivel) => a.empresaId === b.empresaId && a.lojaId === b.lojaId;
const SEM_LOJAS: readonly LojaAcessivel[] = [];
const codigoDe = (erro: unknown): string => (ehErroApp(erro) ? erro.codigo : '');

/** O texto da loja negada: o motivo da situação (`empresa.encerrada`), ou o geral. */
function mensagemDaNegacao(erro: ErroApp, email: string, loja: LojaAcessivel): string {
  const motivo = erro.detalhes?.['motivo'];
  const chave = typeof motivo === 'string' ? `shell.gate.negado.${motivo}` : '';
  const valores = { email, empresa: loja.empresaId, loja: loja.lojaId };
  return chave && temTexto(chave) ? t(chave, valores) : t('shell.gate.negado', valores);
}

export function EmpresaLojaGate({ conta, app, armazenamento, usuario, admin, sair, children }: Props) {
  const rota = lerRota(useLocation().pathname);
  const navegar = useNavigate();
  const [tentativa, setTentativa] = useState(0);
  const [reentrada, setReentrada] = useState(0);
  const [recarregadoPara, setRecarregadoPara] = useState<string | null>(null);
  const [lojas, setLojas] = useState<{ readonly uid: string; readonly tentativa: number; readonly lojas: Lojas }>({
    uid: conta.uid,
    tentativa: 0,
    lojas: { estado: 'carregando' },
  });
  const [aberta, setAberta] = useState<{ readonly chave: string; readonly sessao: ComposicaoDaSessao } | null>(null);
  const [falhaAoAbrir, setFalhaAoAbrir] = useState<{ readonly chave: string; readonly erro: unknown } | null>(null);

  // As lojas da conta e a última em que ela entrou, de novo a cada conta e a cada "Tentar de novo".
  useEffect(() => {
    let valendo = true;
    const ultima = usuario
      ? usuario.lerPerfil(conta.uid).then((r) => {
          // Sem o perfil, vale a loja lembrada no aparelho; a falha fica no console (F14-T05).
          if (r.ok) return r.valor?.ultimoContexto ?? null;
          console.warn('Sem o perfil da conta; vale a loja lembrada no aparelho.', r.erro);
          return null;
        })
      : Promise.resolve(null);
    Promise.all([app.lojasDaConta(conta), ultima]).then(
      ([r, lembrada]) =>
        valendo &&
        setLojas({
          uid: conta.uid,
          tentativa,
          lojas: r.ok ? { estado: 'pronto', lojas: r.valor, lembrada } : { estado: 'falha', erro: r.erro },
        }),
      (erro: unknown) => valendo && setLojas({ uid: conta.uid, tentativa, lojas: { estado: 'falha', erro } }),
    );
    return () => {
      valendo = false;
    };
  }, [app, usuario, conta, tentativa]);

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
  // A última loja da conta (`ultimoContexto`) vale se a conta ainda entra nela; senão, a lembrada neste aparelho.
  const lembrada =
    daConta.estado === 'pronto'
      ? ([daConta.lembrada, lerLojaLembrada(armazenamento, conta.uid)].find(
          (l): l is LojaAcessivel => l !== null && daConta.lojas.some((d) => mesma(d, l)),
        ) ?? null)
      : null;
  const entrada = daConta.estado === 'pronto' ? decidirEntrada(daConta.lojas, rota, lembrada) : null;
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
          setFalhaAoAbrir({ chave, erro: r.erro });
          return;
        }
        lembrarLoja(armazenamento, conta.uid, alvo);
        setAberta({ chave, sessao: r.valor });
      },
      (erro: unknown) => valendo && setFalhaAoAbrir({ chave, erro }),
    );
    return () => {
      valendo = false;
    };
    // `alvo` muda de identidade a cada render; a `chave` diz quando a loja mudou de fato.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, armazenamento, chave, reentrada]);

  const sessao = aberta && aberta.chave === chave ? aberta.sessao : null;
  useColecoesLigadas(sessao);
  useEffect(() => {
    if (!sessao) return;
    const entrarDeNovo = () => {
      setAberta(null);
      setTentativa((n) => n + 1);
    };
    const parar = [
      acompanharMembro(sessao, () => {
        toast.error(t('shell.gate.acessoPerdido'), 0);
        entrarDeNovo();
      }),
      app.acompanharSituacao(sessao, entrarDeNovo),
    ];
    return () => parar.forEach((p) => p());
  }, [app, sessao]);

  const tentarDeNovo = () => {
    setFalhaAoAbrir(null);
    setTentativa((n) => n + 1);
  };
  const email = conta.email ?? conta.uid;
  const trocarDeLoja = () => void navegar(CAMINHO_DA_ESCOLHA);

  if (daConta.estado === 'falha') {
    if (codigoDe(daConta.erro) === 'acesso.negado') return <TelaSemAcesso email={email} sair={sair} />;
    return <TelaDeFalha tentar={tentarDeNovo} sair={sair} mensagem={mensagemDoErro(daConta.erro)} />;
  }
  const falha = chave !== null && falhaAoAbrir?.chave === chave ? falhaAoAbrir.erro : null;
  if (alvo && falha !== null) {
    const codigo = codigoDe(falha);
    if (codigo === MOTIVO_NECESSARIO && admin) {
      return (
        <TelaDoMotivo
          empresa={alvo.empresaId}
          sair={sair}
          registrar={async (motivo) => {
            const r = await admin.registrarAcessoDaPlataforma(alvo.empresaId, motivo);
            if (r.ok) {
              setFalhaAoAbrir(null);
              setReentrada((n) => n + 1);
            }
            return r;
          }}
        />
      );
    }
    if (codigo === 'acesso.negado' && ehErroApp(falha)) {
      const outras = daConta.estado === 'pronto' && daConta.lojas.some((l) => !mesma(l, alvo));
      return (
        <TelaSemAcesso
          email={email}
          sair={sair}
          mensagem={mensagemDaNegacao(falha, email, alvo)}
          outraLoja={outras ? trocarDeLoja : undefined}
        />
      );
    }
    return (
      <TelaDeFalha
        tentar={tentarDeNovo}
        sair={sair}
        titulo={t('shell.gate.abrir.titulo')}
        mensagem={mensagemDoErro(falha)}
      />
    );
  }
  if (!entrada) return <TelaDeCarregamento />;
  if (entrada.tipo === 'semAcesso') return <TelaSemAcesso email={email} sair={sair} />;
  if (entrada.tipo === 'escolher') {
    if (rota.tipo !== 'escolher') return <Navigate to={CAMINHO_DA_ESCOLHA} replace />;
    return (
      <TelaDeEscolha
        lojas={daConta.estado === 'pronto' ? daConta.lojas : SEM_LOJAS}
        lerNomes={app.nomesDasLojas}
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
  const variasLojas = daConta.estado === 'pronto' && daConta.lojas.length > 1;
  return children(sessao, entrada.loja, variasLojas ? trocarDeLoja : undefined);
}
