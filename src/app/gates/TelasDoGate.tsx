// As telas do `EmpresaLojaGate` (F4-T06.a; plano §4.6): a escolha da loja (`/escolher`), "sem acesso" e a falha ao
// carregar as lojas da conta (e, desde a F4-T06.b, ao preparar o aparelho para a conta). CSS Modules desde a F5-T02.d.
import type { ReactNode } from 'react';

import type { LojaAcessivel } from '@plataforma/aplicacao/participacoes';
import { t } from '@plataforma/i18n/t';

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

export function TelaDeEscolha({
  lojas,
  escolher,
}: {
  lojas: readonly LojaAcessivel[];
  escolher: (loja: LojaAcessivel) => void;
}) {
  return (
    <Moldura titulo={t('shell.gate.escolher.titulo')} mensagem={t('shell.gate.escolher.mensagem')}>
      <div className={css.lojas}>
        {lojas.map((loja) => (
          <button
            key={`${loja.empresaId}/${loja.lojaId}`}
            type="button"
            className={css.botao}
            onClick={() => escolher(loja)}
          >
            {t('shell.gate.loja', { empresa: loja.empresaId, loja: loja.lojaId })}
          </button>
        ))}
      </div>
    </Moldura>
  );
}

export function TelaSemAcesso({ email, sair }: { email: string; sair: () => void }) {
  return (
    <Moldura titulo={t('shell.gate.semAcesso.titulo')} mensagem={t('shell.gate.semAcesso.mensagem', { email })}>
      <button type="button" className={css.botao} onClick={sair}>
        {t('shell.gate.sair')}
      </button>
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
