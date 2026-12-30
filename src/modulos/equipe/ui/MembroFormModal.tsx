import { useRef, useState, type FormEvent } from 'react';

import type { PapelDaEmpresa, PapelDaLoja } from '@plataforma/acesso/acesso';
import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';
import { UsoDoPlano } from '@plataforma/ui/sessao/UsoDoPlano';
import { useLimitesDoCadastro } from '@plataforma/ui/sessao/useLimitesDoCadastro';

import type { LojaDaEquipe } from '../aplicacao/equipe';
import type { EntradaDeMembro, EscopoDeGestao, MembroDaEquipe } from '../aplicacao/membros';
import css from './TelaDeEquipe.module.css';

interface Props {
  readonly aberto: boolean;
  readonly aoFechar: () => void;
  readonly membro: MembroDaEquipe | null;
  readonly lojas: readonly LojaDaEquipe[];
  readonly lojaAtualId: string;
  readonly escopo: EscopoDeGestao;
  readonly aoSalvar: (entrada: EntradaDeMembro) => Promise<boolean>;
}

export function MembroFormModal({ aberto, aoFechar, membro, lojas, lojaAtualId, escopo, aoSalvar }: Props) {
  const [uid, setUid] = useState(membro?.uid ?? '');
  const [nome, setNome] = useState(membro?.nome ?? '');
  const [papelEmpresa, setPapelEmpresa] = useState<PapelDaEmpresa | ''>(membro?.papelEmpresa ?? '');
  const [papeisLoja, setPapeisLoja] = useState<Record<string, PapelDaLoja | ''>>(() => {
    if (membro) return { ...membro.lojas };
    return escopo === 'vendedores' ? { [lojaAtualId]: 'vendedor' } : {};
  });
  const [salvando, setSalvando] = useState(false);
  const primeiroCampo = useRef<HTMLInputElement>(null);
  // O membro novo, ativo, conta no plano: o "N de M" e, com limite, só com conexão (F14-T03.c; plano §4.6).
  const limites = useLimitesDoCadastro(membro ? [] : ['membros']);

  const lojasVisiveis = escopo === 'vendedores' ? lojas.filter((l) => l.id === lojaAtualId) : lojas;

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const lojasLimpo: Record<string, PapelDaLoja> = {};
      for (const [id, papel] of Object.entries(papeisLoja)) {
        if (papel === 'gerente' || papel === 'vendedor') lojasLimpo[id] = papel;
      }
      const ok = await aoSalvar({
        uid: (membro?.uid ?? uid).trim(),
        nome: nome.trim(),
        papelEmpresa: escopo === 'empresa' && papelEmpresa ? papelEmpresa : null,
        lojas: lojasLimpo,
        ativo: membro ? membro.ativo : true,
      });
      if (ok) aoFechar();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Janela
      aberta={aberto}
      aoFechar={aoFechar}
      titulo={membro ? t('equipe.editar') : t('equipe.novoMembro')}
      focoInicial={primeiroCampo}
    >
      <form onSubmit={(e) => void enviar(e)} className={css.formulario}>
        {!membro && (
          <Field rotulo={t('equipe.campo.uid')} className={css.campo} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                ref={primeiroCampo}
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                required
                className={css.entrada}
              />
            )}
          </Field>
        )}
        <Field rotulo={t('equipe.campo.nome')} className={css.campo} classeDoRotulo={css.rotulo}>
          {(campo) => (
            <input
              {...campo}
              ref={membro ? primeiroCampo : undefined}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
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
                <option value="gerente">{t('equipe.papel.gerenteEmpresa')}</option>
                {/* D-93: ninguém vira titular pela tela; o titular só aparece no próprio membro titular (o admin o vê). */}
                {membro?.papelEmpresa === 'titular' && <option value="titular">{t('equipe.papel.titular')}</option>}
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
        <UsoDoPlano limites={limites} />
        <div className={css.rodape}>
          <button type="button" onClick={aoFechar} className={css.secundario}>
            {t('equipe.cancelar')}
          </button>
          <button type="submit" disabled={salvando || !limites.podeSalvar} className={css.primario}>
            {t('equipe.salvar')}
          </button>
        </div>
      </form>
    </Janela>
  );
}
