// Tela de aceite de convite `/convite/:empresaId/:conviteId` (F8-T11; D-48).
import { useEffect, useState, type FormEvent } from 'react';

import type { Autenticacao, ContaLogada } from '@plataforma/aplicacao/autenticacao';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';

import { podeAceitarConvite, type ConviteDaEquipe } from '../aplicacao/convites';
import type { AceiteDeConvitePublico } from '../aplicacao/equipe';
import { validarSenha } from '../dominio/senha';
import css from './TelaDeLogin.module.css';

interface Props {
  readonly empresaId: string;
  readonly conviteId: string;
  readonly conta: ContaLogada | null;
  readonly autenticacao: Autenticacao;
  readonly aceite: AceiteDeConvitePublico;
  readonly aoConcluir: () => void;
  readonly aoIrParaLogin: () => void;
}

export function TelaDeConvite({ empresaId, conviteId, conta, autenticacao, aceite, aoConcluir, aoIrParaLogin }: Props) {
  const [modo, setModo] = useState<'criar' | 'entrar'>('criar');
  const [email, setEmail] = useState(conta?.email ?? '');
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [leitura, setLeitura] = useState<{
    readonly uid: string;
    readonly convite: ConviteDaEquipe | null;
    readonly erro: string;
    readonly bloqueada: boolean;
  } | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  useEffect(() => {
    if (!conta) return;
    let ativo = true;
    void aceite.lerConvite(empresaId, conviteId).then((r) => {
      if (!ativo) return;
      if (r.ok) {
        if (!r.valor) {
          setLeitura({ uid: conta.uid, convite: null, erro: t('convite.invalido'), bloqueada: true });
        } else {
          const valid = podeAceitarConvite(r.valor, conta.email, new Date());
          const msg = valid.ok
            ? ''
            : valid.motivo === 'emailDiferente'
              ? t('convite.emailDiferente', { email: r.valor.email })
              : t('convite.invalido');
          setLeitura({ uid: conta.uid, convite: r.valor, erro: msg, bloqueada: !valid.ok });
        }
      } else {
        setLeitura({ uid: conta.uid, convite: null, erro: mensagemDoErro(r.erro), bloqueada: true });
      }
    });
    return () => {
      ativo = false;
    };
  }, [aceite, conta, conviteId, empresaId]);

  const leituraDaConta = conta && leitura?.uid === conta.uid ? leitura : null;
  const carregando = Boolean(conta && !leituraDaConta);
  const convite = leituraDaConta?.convite ?? null;
  const erro = erroEnvio || leituraDaConta?.erro || '';
  const contaBloqueadaNoConvite = Boolean(conta && leituraDaConta?.bloqueada);

  const sairDaConta = async () => {
    setErroEnvio('');
    setLeitura(null);
    await autenticacao.sair();
  };

  const autenticarEAceitar = async (e: FormEvent) => {
    e.preventDefault();
    setErroEnvio('');
    setProcessando(true);
    try {
      let contaAtual = conta;
      if (!contaAtual) {
        if (modo === 'criar') {
          const v = validarSenha(senha);
          if (!v.valida && v.motivo) {
            setErroEnvio(t(`convite.senhaInvalida.${v.motivo}`));
            return;
          }
          if (!autenticacao.criarConta) {
            setErroEnvio(t('erro.login.cadastroDesativado'));
            return;
          }
          const r = await autenticacao.criarConta(email.trim(), senha);
          if (!r.ok) {
            setErroEnvio(mensagemDoErro(r.erro));
            return;
          }
          contaAtual = r.valor;
        } else {
          const r = await autenticacao.entrar(email.trim(), senha);
          if (!r.ok) {
            setErroEnvio(mensagemDoErro(r.erro));
            return;
          }
          contaAtual = r.valor;
        }
      }

      const lido = convite ? { ok: true as const, valor: convite } : await aceite.lerConvite(empresaId, conviteId);
      if (!lido.ok || !lido.valor) {
        setErroEnvio(t('convite.invalido'));
        return;
      }
      const valid = podeAceitarConvite(lido.valor, contaAtual.email, new Date());
      if (!valid.ok) {
        setErroEnvio(
          valid.motivo === 'emailDiferente'
            ? t('convite.emailDiferente', { email: lido.valor.email })
            : t('convite.invalido'),
        );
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
        </div>
        {erro && (
          <div role="alert" className={css.erro}>
            <span>{erro}</span>
          </div>
        )}
        {!carregando && contaBloqueadaNoConvite && (
          <div className={css.formulario}>
            <button type="button" onClick={() => void sairDaConta()} className={css.entrar}>
              {t('shell.gate.sair')}
            </button>
            <button type="button" onClick={aoIrParaLogin} className={css.esqueci}>
              {t('convite.irParaLogin')}
            </button>
          </div>
        )}
        {!carregando && !contaBloqueadaNoConvite && (
          <form onSubmit={(e) => void autenticarEAceitar(e)} className={css.formulario}>
            {!conta && (
              <div>
                <button
                  type="button"
                  onClick={() => setModo(modo === 'criar' ? 'entrar' : 'criar')}
                  className={css.esqueci}
                >
                  {modo === 'criar' ? t('convite.modo.entrar') : t('convite.modo.criar')}
                </button>
              </div>
            )}
            <label>
              <span className={css.rotulo}>{t('convite.campo.nome')}</span>
              <input value={nome} onChange={(e) => setNome(e.target.value)} required className={css.entrada} />
            </label>
            {!conta && (
              <>
                <label>
                  <span className={css.rotulo}>{t('login.email')}</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={css.entrada}
                  />
                </label>
                <label>
                  <span className={css.rotulo}>{t('convite.campo.senha')}</span>
                  <input
                    type="password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    required
                    className={css.entrada}
                  />
                </label>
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

export default TelaDeConvite;
