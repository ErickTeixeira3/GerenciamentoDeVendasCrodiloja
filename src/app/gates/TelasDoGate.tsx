// As telas do `EmpresaLojaGate` (F4-T06.a; plano §4.6): a escolha da loja (`/escolher`), "sem acesso" e a falha ao
// carregar as lojas da conta (e, desde a F4-T06.b, ao preparar o aparelho para a conta). CSS Modules desde a F5-T02.d.
// Desde a F12-T06: o motivo da falha ou da falta de acesso, e o motivo do acesso da plataforma (D-71, AF-20). Desde a
// F15-T05.d, a escolha mostra os nomes da empresa e da loja (AF-70); antes, os ids.
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

import { validarMotivoDeAcesso } from '@modulos/admin/publico/dominio';
import type { LojaAcessivel } from '@plataforma/aplicacao/participacoes';
import type { Result } from '@plataforma/dominio/erros';
import { mensagemDoErro } from '@plataforma/i18n/erros';
import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';

import type { LojaComNome } from '../entradaNaLoja';
import css from './Gates.module.css';

function Moldura({ titulo, mensagem, children }: { titulo: string; mensagem: string; children: ReactNode }) {
  return (
    <main className={css.moldura}>
      <h1 className={css.titulo}>{titulo}</h1>
      <p className={css.mensagem}>{mensagem}</p>
      {children}
    </main>
  );
}

const chaveDe = (loja: LojaAcessivel) => `${loja.empresaId}/${loja.lojaId}`;

export function TelaDeEscolha({
  lojas,
  lerNomes,
  escolher,
}: {
  lojas: readonly LojaAcessivel[];
  lerNomes: (lojas: readonly LojaAcessivel[]) => Promise<readonly LojaComNome[]>;
  escolher: (loja: LojaAcessivel) => void;
}) {
  const [nomes, setNomes] = useState<ReadonlyMap<string, LojaComNome>>(() => new Map());
  useEffect(() => {
    let valendo = true;
    lerNomes(lojas).then(
      (lidas) => valendo && setNomes(new Map(lidas.map((l) => [chaveDe(l), l]))),
      // Sem os nomes, a escolha continua, com os ids.
      (erro: unknown) => console.warn('Sem os nomes das lojas; a escolha mostra os códigos.', erro),
    );
    return () => {
      valendo = false;
    };
  }, [lojas, lerNomes]);
  return (
    <Moldura titulo={t('shell.gate.escolher.titulo')} mensagem={t('shell.gate.escolher.mensagem')}>
      <div className={css.lojas}>
        {lojas.map((loja) => (
          <button key={chaveDe(loja)} type="button" className={css.botao} onClick={() => escolher(loja)}>
            {t('shell.gate.loja', {
              empresa: nomes.get(chaveDe(loja))?.nomeDaEmpresa ?? loja.empresaId,
              loja: nomes.get(chaveDe(loja))?.nomeDaLoja ?? loja.lojaId,
            })}
          </button>
        ))}
      </div>
    </Moldura>
  );
}

/** "Sem acesso": a conta sem loja nenhuma ou, com `mensagem`, o motivo da loja negada (F12-T06). */
export function TelaSemAcesso({
  email,
  sair,
  mensagem = t('shell.gate.semAcesso.mensagem', { email }),
  outraLoja,
}: {
  email: string;
  sair: () => void;
  mensagem?: string;
  /** Com outras lojas, leva à escolha. */
  outraLoja?: (() => void) | undefined;
}) {
  return (
    <Moldura titulo={t('shell.gate.semAcesso.titulo')} mensagem={mensagem}>
      <div className={css.linha}>
        {outraLoja && (
          <button type="button" className={css.botao} onClick={outraLoja}>
            {t('shell.gate.outraLoja')}
          </button>
        )}
        <button type="button" className={css.botao} onClick={sair}>
          {t('shell.gate.sair')}
        </button>
      </div>
    </Moldura>
  );
}

/**
 * O motivo do acesso da plataforma (D-71, AF-20): o admin que não é membro da empresa informa o motivo, que vai para
 * a auditoria dela, antes de a loja abrir.
 */
export function TelaDoMotivo({
  empresa,
  registrar,
  sair,
}: {
  empresa: string;
  registrar: (motivo: string) => Promise<Result<void>>;
  sair: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const valido = validarMotivoDeAcesso(motivo);
    if (!valido.ok) {
      setErro(t('admin.acesso.motivoCurto'));
      return;
    }
    setErro(null);
    setEnviando(true);
    const r = await registrar(valido.motivo);
    setEnviando(false);
    if (!r.ok) setErro(mensagemDoErro(r.erro));
  };
  return (
    <Moldura titulo={t('shell.gate.motivo.titulo')} mensagem={t('shell.gate.motivo.mensagem', { empresa })}>
      <form className={css.formulario} onSubmit={(e) => void enviar(e)}>
        <Field rotulo={t('admin.acesso.motivo')} className={css.campo} classeDoRotulo={css.rotulo}>
          {(campo) => (
            <textarea {...campo} value={motivo} rows={3} maxLength={500} onChange={(e) => setMotivo(e.target.value)} />
          )}
        </Field>
        {erro && (
          <p role="alert" className={css.aviso}>
            {erro}
          </p>
        )}
        <div className={css.linha}>
          <button type="submit" className={css.primario} disabled={enviando}>
            {t('admin.acesso.confirmar')}
          </button>
          <button type="button" className={css.botao} onClick={sair}>
            {t('shell.gate.sair')}
          </button>
        </div>
      </form>
    </Moldura>
  );
}

export function TelaDeFalha({
  tentar,
  sair,
  titulo = t('shell.gate.falha.titulo'),
  mensagem = t('shell.gate.falha.mensagem'),
}: {
  tentar: () => void;
  sair: () => void;
  titulo?: string;
  mensagem?: string;
}) {
  return (
    <Moldura titulo={titulo} mensagem={mensagem}>
      <div className={css.linha}>
        <button type="button" className={css.botao} onClick={tentar}>
          {t('shell.gate.tentar')}
        </button>
        <button type="button" className={css.botao} onClick={sair}>
          {t('shell.gate.sair')}
        </button>
      </div>
    </Moldura>
  );
}
