// Tela de aceite de convite `/convite/:empresaId/:conviteId` (F8-T11; D-48). Desde a F12-T05 (AF-19, D-90):
// - o convite só liga uma conta que já existe: com o cadastro público desligado, quem não tem conta recebe uma criada
//   pelo admin da plataforma, e a tela explica isso (não há "criar senha");
// - a conta que entra pelo convite prepara o aparelho (`prepararConta`, F4-T06) antes de ler ou gravar;
// - sair da conta segue a regra da troca de conta: só sem envios pendentes (`sair`), com o motivo quando não dá.
import { useEffect, useState, type FormEvent } from 'react';

import type { Autenticacao, ContaLogada } from '@plataforma/aplicacao/autenticacao';
import type { ErroApp, Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';

import { podeAceitarConvite, type ConviteDaEquipe } from '../aplicacao/convites';
import type { AceiteDeConvitePublico } from '../aplicacao/equipe';
import css from './TelaDeLogin.module.css';

interface Props {
  readonly empresaId: string;
  readonly conviteId: string;
  readonly conta: ContaLogada | null;
  readonly autenticacao: Pick<Autenticacao, 'entrar'>;
  readonly aceite: AceiteDeConvitePublico;
  /** Prepara o aparelho para a conta (F4-T06): com outra conta antes, limpa o cache dela. */
  readonly prepararConta: (uid: string) => Promise<Result<unknown>>;
  /** Sai da conta só sem envios pendentes (F4-T06, RSK-20). */
  readonly sair: () => Promise<Result<void>>;
  readonly aoConcluir: () => void;
  readonly aoIrParaLogin: () => void;
}

interface Leitura {
  readonly uid: string;
  readonly convite: ConviteDaEquipe | null;
  readonly erro: string;
  readonly bloqueada: boolean;
}

/** O motivo de o convite não servir para a conta, ou `''`. */
function motivoDoConvite(convite: ConviteDaEquipe, email: ContaLogada['email']): string {
  const valido = podeAceitarConvite(convite, email, new Date());
  if (valido.ok) return '';
  return valido.motivo === 'emailDiferente'
    ? t('convite.emailDiferente', { email: convite.email })
    : t('convite.invalido');
}

function interpretar(conta: ContaLogada, r: Result<ConviteDaEquipe | null>): Leitura {
  if (!r.ok) return { uid: conta.uid, convite: null, erro: mensagemDoErro(r.erro), bloqueada: true };
  if (!r.valor) return { uid: conta.uid, convite: null, erro: t('convite.invalido'), bloqueada: true };
  const erro = motivoDoConvite(r.valor, conta.email);
  return { uid: conta.uid, convite: r.valor, erro, bloqueada: erro !== '' };
}

const bloqueio = (conta: ContaLogada, erro: ErroApp): Leitura => ({
  uid: conta.uid,
  convite: null,
  erro: mensagemDoErro(erro),
  bloqueada: true,
});

export function TelaDeConvite(props: Props) {
  const { empresaId, conviteId, conta, autenticacao, aceite, prepararConta, sair, aoConcluir, aoIrParaLogin } = props;
  const [email, setEmail] = useState(conta?.email ?? '');
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [leitura, setLeitura] = useState<Leitura | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  useEffect(() => {
    if (!conta) return;
    let ativo = true;
    void (async () => {
      const preparo = await prepararConta(conta.uid);
      if (!ativo) return;
      if (!preparo.ok) {
        setLeitura(bloqueio(conta, preparo.erro));
        return;
      }
      const r = await aceite.lerConvite(empresaId, conviteId);
      if (ativo) setLeitura(interpretar(conta, r));
    })();
    return () => {
      ativo = false;
    };
  }, [aceite, conta, conviteId, empresaId, prepararConta]);

  const leituraDaConta = conta && leitura?.uid === conta.uid ? leitura : null;
  const carregando = Boolean(conta && !leituraDaConta);
  const convite = leituraDaConta?.convite ?? null;
  const erro = erroEnvio || leituraDaConta?.erro || '';
  const contaBloqueadaNoConvite = Boolean(conta && leituraDaConta?.bloqueada);

  const sairDaConta = async () => {
    setErroEnvio('');
    setProcessando(true);
    const r = await sair();
    setProcessando(false);
    if (!r.ok) {
      setErroEnvio(mensagemDoErro(r.erro));
      return;
    }
    setLeitura(null);
  };

  const autenticarEAceitar = async (e: FormEvent) => {
    e.preventDefault();
    setErroEnvio('');
    setProcessando(true);
    try {
      let contaAtual = conta;
      if (!contaAtual) {
        const r = await autenticacao.entrar(email.trim(), senha);
        if (!r.ok) {
          setErroEnvio(mensagemDoErro(r.erro));
          return;
        }
        contaAtual = r.valor;
        const preparo = await prepararConta(contaAtual.uid);
        if (!preparo.ok) {
          setErroEnvio(mensagemDoErro(preparo.erro));
          return;
        }
      }

      const lido = convite ? { ok: true as const, valor: convite } : await aceite.lerConvite(empresaId, conviteId);
      if (!lido.ok || !lido.valor) {
        setErroEnvio(t('convite.invalido'));
        return;
      }
      const motivo = motivoDoConvite(lido.valor, contaAtual.email);
      if (motivo) {
        setErroEnvio(motivo);
        return;
      }
      const aceito = await aceite.aceitarConvite(empresaId, lido.valor, contaAtual, nome);
      if (!aceito.ok) {
        setErroEnvio(mensagemDoErro(aceito.erro));
        return;
      }
      aoConcluir();
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div className={css.tela}>
      <div className={css.cartao}>
        <div className={css.cabecalho}>
          <h1 className={css.nome}>{t('convite.titulo')}</h1>
          {!conta && <p className={css.descricao}>{t('convite.semConta')}</p>}
        </div>
        {erro && (
          <div role="alert" className={css.erro}>
            <span>{erro}</span>
          </div>
        )}
        {!carregando && contaBloqueadaNoConvite && (
          <div className={css.formulario}>
            <button type="button" onClick={() => void sairDaConta()} disabled={processando} className={css.entrar}>
              {t('shell.gate.sair')}
            </button>
            <button type="button" onClick={aoIrParaLogin} className={css.esqueci}>
              {t('convite.irParaLogin')}
            </button>
          </div>
        )}
        {!carregando && !contaBloqueadaNoConvite && (
          <form onSubmit={(e) => void autenticarEAceitar(e)} className={css.formulario}>
            <Field rotulo={t('convite.campo.nome')} classeDoRotulo={css.rotulo}>
              {(campo) => (
                <input
                  {...campo}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  className={css.entrada}
                />
              )}
            </Field>
            {!conta && (
              <>
                <Field rotulo={t('login.email')} classeDoRotulo={css.rotulo}>
                  {(campo) => (
                    <input
                      {...campo}
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className={css.entrada}
                    />
                  )}
                </Field>
                <Field rotulo={t('convite.campo.senha')} classeDoRotulo={css.rotulo}>
                  {(campo) => (
                    <input
                      {...campo}
                      type="password"
                      autoComplete="current-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      required
                      className={css.entrada}
                    />
                  )}
                </Field>
              </>
            )}
            <button type="submit" disabled={processando} className={css.entrar}>
              {processando ? t('convite.entrando') : t('convite.aceitar')}
            </button>
            <button type="button" onClick={aoIrParaLogin} className={css.esqueci}>
              {t('convite.irParaLogin')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
