import { useRef, useState, type FormEvent } from 'react';

import type { PapelDaEmpresa, PapelDaLoja } from '@plataforma/acesso/acesso';
import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';

import type { EntradaDeConvite } from '../aplicacao/convites';
import type { LojaDaEquipe } from '../aplicacao/equipe';
import type { EscopoDeGestao } from '../aplicacao/membros';
import css from './TelaDeEquipe.module.css';

interface Props {
  readonly aberto: boolean;
  readonly aoFechar: () => void;
  readonly lojas: readonly LojaDaEquipe[];
  readonly lojaAtualId: string;
  readonly escopo: EscopoDeGestao;
  readonly aoCriar: (entrada: EntradaDeConvite) => Promise<boolean>;
}

export function ConviteFormModal({ aberto, aoFechar, lojas, lojaAtualId, escopo, aoCriar }: Props) {
  const [email, setEmail] = useState('');
  const [papelEmpresa, setPapelEmpresa] = useState<PapelDaEmpresa | ''>('');
  const [papeisLoja, setPapeisLoja] = useState<Record<string, PapelDaLoja | ''>>(
    escopo === 'vendedores' ? { [lojaAtualId]: 'vendedor' } : {},
  );
  const [salvando, setSalvando] = useState(false);
  const primeiroCampo = useRef<HTMLInputElement>(null);

  const lojasVisiveis = escopo === 'vendedores' ? lojas.filter((l) => l.id === lojaAtualId) : lojas;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const lojasLimpo: Record<string, PapelDaLoja> = {};
      for (const [id, papel] of Object.entries(papeisLoja)) {
        if (papel === 'gerente' || papel === 'vendedor') lojasLimpo[id] = papel;
      }
      const ok = await aoCriar({
        email: email.trim(),
        papelEmpresa: escopo === 'empresa' && papelEmpresa ? papelEmpresa : null,
        lojas: lojasLimpo,
      });
      if (ok) aoFechar();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Janela aberta={aberto} aoFechar={aoFechar} titulo={t('equipe.novoConvite')} focoInicial={primeiroCampo}>
      <form onSubmit={(e) => void enviar(e)} className={css.formulario}>
        <Field rotulo={t('equipe.campo.email')} className={css.campo} classeDoRotulo={css.rotulo}>
          {(campo) => (
            <input
              {...campo}
              ref={primeiroCampo}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={css.entrada}
            />
          )}
        </Field>
        {escopo === 'empresa' && (
          <Field rotulo={t('equipe.campo.papelEmpresa')} className={css.campo} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <select
                {...campo}
                value={papelEmpresa}
                onChange={(e) => setPapelEmpresa(e.target.value as PapelDaEmpresa | '')}
                className={css.entrada}
              >
                <option value="">{t('equipe.papel.nenhum')}</option>
                {/* D-93: nenhum convite leva o papel de titular. */}
                <option value="gerente">{t('equipe.papel.gerenteEmpresa')}</option>
              </select>
            )}
          </Field>
        )}
        <div className={css.campo}>
          <span className={css.rotulo}>{t('equipe.campo.lojas')}</span>
          {lojasVisiveis.map((loja) => (
            <div key={loja.id} className={css.linhaLoja}>
              <span>{loja.nome}</span>
              <select
                aria-label={loja.nome}
                value={papeisLoja[loja.id] ?? ''}
                onChange={(e) => setPapeisLoja({ ...papeisLoja, [loja.id]: e.target.value as PapelDaLoja | '' })}
                className={css.entrada}
              >
                <option value="">—</option>
                {escopo !== 'vendedores' && <option value="gerente">{t('equipe.papel.gerenteLoja')}</option>}
                <option value="vendedor">{t('equipe.papel.vendedor')}</option>
              </select>
            </div>
          ))}
        </div>
        <div className={css.rodape}>
          <button type="button" onClick={aoFechar} className={css.secundario}>
            {t('equipe.cancelar')}
          </button>
          <button type="submit" disabled={salvando} className={css.primario}>
            {t('equipe.salvar')}
          </button>
        </div>
      </form>
    </Janela>
  );
}
