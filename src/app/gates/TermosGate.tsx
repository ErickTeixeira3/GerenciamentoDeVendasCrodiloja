// Gate de aceite dos Termos de Uso e Política de Privacidade (F8-T13; D-49).
// Em caso de falha de leitura (ex.: sem rede), não bloqueia o uso offline (A6).
import { useEffect, useState, type ReactNode } from 'react';

import type { Relogio } from '@plataforma/aplicacao/portas';
import type { RepositorioDeUsuario } from '@plataforma/aplicacao/usuario';
import {
  DOCUMENTOS_LEGAIS_ATUAIS,
  registrarAceites,
  termosPendentes,
  type AceiteDeTermo,
  type DocumentoLegal,
} from '@plataforma/dominio/termos';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';

import { TelaDeCarregamento } from '../layout/TelaDeCarregamento';
import css from './TermosGate.module.css';

interface Props {
  readonly uid: string;
  readonly usuario: RepositorioDeUsuario;
  readonly relogio: Relogio;
  readonly sair: () => void;
  readonly documentos?: readonly DocumentoLegal[];
  readonly children: ReactNode;
}

type Estado =
  | { readonly tipo: 'carregando' }
  | { readonly tipo: 'ok' }
  | {
      readonly tipo: 'pendente';
      readonly aceitesAtuais: readonly AceiteDeTermo[];
      readonly pendentes: readonly DocumentoLegal[];
    };

export function TermosGate({ uid, usuario, relogio, sair, documentos = DOCUMENTOS_LEGAIS_ATUAIS, children }: Props) {
  const [estado, setEstado] = useState<{ readonly uid: string; readonly valor: Estado }>({
    uid,
    valor: { tipo: 'carregando' },
  });
  const [marcado, setMarcado] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    void usuario.lerPerfil(uid).then((r) => {
      if (!vivo) return;
      // Sem o perfil (sem rede e fora do cache, por exemplo), a conta segue, como antes: os termos são pedidos na
      // próxima leitura. A falha fica no console (F14-T05).
      if (!r.ok) {
        console.warn('TermosGate: sem o perfil da conta; os termos ficam para a próxima abertura.', r.erro);
        setEstado({ uid, valor: { tipo: 'ok' } });
        return;
      }
      const aceitesAtuais = r.valor?.aceites ?? [];
      const pendentes = termosPendentes(aceitesAtuais, documentos);
      setEstado({
        uid,
        valor: pendentes.length === 0 ? { tipo: 'ok' } : { tipo: 'pendente', aceitesAtuais, pendentes },
      });
    });
    return () => {
      vivo = false;
    };
  }, [documentos, uid, usuario]);

  const atual: Estado = estado.uid === uid ? estado.valor : { tipo: 'carregando' };
  if (atual.tipo === 'carregando') return <TelaDeCarregamento />;
  if (atual.tipo === 'ok') return <>{children}</>;

  const confirmar = async () => {
    setSalvando(true);
    setErro('');
    try {
      const novos = registrarAceites(atual.aceitesAtuais, atual.pendentes, relogio.agora());
      const r = await usuario.salvarAceites(uid, novos);
      if (!r.ok) {
        setErro(t('termos.erro', { mensagem: mensagemDoErro(r.erro) }));
        return;
      }
      setEstado({ uid, valor: { tipo: 'ok' } });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <main className={css.moldura}>
      <h1 className={css.titulo}>{t('termos.titulo')}</h1>
      {atual.pendentes.map((doc) => (
        <section key={`${doc.documento}-${doc.versao}`} className={css.documento}>
          <div className={css.cabecalhoDoc}>
            <h2 className={css.nomeDoc}>{t(doc.tituloChave)}</h2>
            <span className={css.versao}>{t('termos.versao', { versao: doc.versao })}</span>
          </div>
          <p className={css.textoDoc}>{t(doc.resumoChave)}</p>
        </section>
      ))}
      {erro && (
        <div role="alert" className={css.erro}>
          {erro}
        </div>
      )}
      <label className={css.aceite}>
        <input type="checkbox" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
        <span>{t('termos.aceito')}</span>
      </label>
      <div className={css.acoes}>
        <button type="button" onClick={sair} className={css.secundario}>
          {t('shell.gate.sair')}
        </button>
        <button type="button" disabled={!marcado || salvando} onClick={() => void confirmar()} className={css.primario}>
          {salvando ? t('termos.salvando') : t('termos.continuar')}
        </button>
      </div>
    </main>
  );
}
