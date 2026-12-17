import { useState, type FormEvent } from 'react';

import type { PapelDaEmpresa, PapelDaLoja } from '@plataforma/acesso/acesso';
import { t } from '@plataforma/i18n/t';
import { Modal } from '@plataforma/ui/componentes/Modal';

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
    <Modal aberto={aberto} aoFechar={aoFechar} rotulo={t('equipe.novoConvite')}>
      <div className={css.cartao}>
        <form onSubmit={(e) => void enviar(e)} className={css.formulario}>
          <h2 className={css.titulo}>{t('equipe.novoConvite')}</h2>
          <label className={css.campo}>
            <span className={css.rotulo}>{t('equipe.campo.email')}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={css.entrada}
            />
          </label>
          {escopo === 'empresa' && (
            <label className={css.campo}>
              <span className={css.rotulo}>{t('equipe.campo.papelEmpresa')}</span>
              <select
                value={papelEmpresa}
                onChange={(e) => setPapelEmpresa(e.target.value as PapelDaEmpresa | '')}
                className={css.entrada}
              >
                <option value="">{t('equipe.papel.nenhum')}</option>
                <option value="gerente">{t('equipe.papel.gerenteEmpresa')}</option>
                <option value="titular">{t('equipe.papel.titular')}</option>
              </select>
            </label>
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
      </div>
    </Modal>
  );
}
