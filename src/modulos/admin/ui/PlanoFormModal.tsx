import { useRef, useState, type FormEvent } from 'react';

import { LIMITES } from '@plataforma/assinatura/assinatura';
import { t } from '@plataforma/i18n/t';
import { Field } from '@plataforma/ui/componentes/Field';
import { Janela } from '@plataforma/ui/componentes/Janela';

import type { EntradaDePlano, PlanoCadastrado } from '../aplicacao/planos';
import css from './TelaDeAdmin.module.css';

interface Props {
  readonly aberto: boolean;
  readonly aoFechar: () => void;
  readonly plano: PlanoCadastrado | null;
  readonly aoSalvar: (entrada: EntradaDePlano) => Promise<boolean>;
}

export function PlanoFormModal({ aberto, aoFechar, plano, aoSalvar }: Props) {
  const [id, setId] = useState(plano?.id ?? '');
  const [nome, setNome] = useState(plano?.nome ?? '');
  const [publico, setPublico] = useState(plano?.publico ?? true);
  const [testeDias, setTesteDias] = useState(String(plano?.testeDias ?? 0));
  const [ordem, setOrdem] = useState(String(plano?.ordem ?? 1));
  const [limites, setLimites] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      LIMITES.map((k) => [
        k,
        plano?.limites[k] === null || plano?.limites[k] === undefined ? '' : String(plano.limites[k]),
      ]),
    ),
  );
  const [salvando, setSalvando] = useState(false);
  const primeiroCampo = useRef<HTMLInputElement>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const limitesNum: Record<string, number | null> = {};
      for (const k of LIMITES) {
        const txt = (limites[k] ?? '').trim();
        limitesNum[k] = txt === '' ? null : Number(txt);
      }
      const ok = await aoSalvar({
        id: (plano?.id ?? id).trim(),
        nome: nome.trim(),
        publico,
        limites: limitesNum,
        recursos: plano?.recursos ?? {},
        testeDias: Number(testeDias) || 0,
        ordem: Number(ordem) || 0,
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
      titulo={plano ? plano.nome : t('admin.novoPlano')}
      focoInicial={primeiroCampo}
    >
      <form onSubmit={(e) => void enviar(e)} className={css.formulario}>
        {!plano && (
          <Field rotulo={t('admin.plano.id')} className={css.campo} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                ref={primeiroCampo}
                value={id}
                onChange={(e) => setId(e.target.value)}
                required
                className={css.entrada}
              />
            )}
          </Field>
        )}
        <Field rotulo={t('admin.plano.nome')} className={css.campo} classeDoRotulo={css.rotulo}>
          {(campo) => (
            <input
              {...campo}
              ref={plano ? primeiroCampo : undefined}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              className={css.entrada}
            />
          )}
        </Field>
        <div className={css.grade2}>
          <Field rotulo={t('admin.plano.testeDias')} className={css.campo} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                type="number"
                min={0}
                value={testeDias}
                onChange={(e) => setTesteDias(e.target.value)}
                className={css.entrada}
              />
            )}
          </Field>
          <Field rotulo={t('admin.plano.ordem')} className={css.campo} classeDoRotulo={css.rotulo}>
            {(campo) => (
              <input
                {...campo}
                type="number"
                min={0}
                value={ordem}
                onChange={(e) => setOrdem(e.target.value)}
                className={css.entrada}
              />
            )}
          </Field>
        </div>
        <label className={css.acoes}>
          <input type="checkbox" checked={publico} onChange={(e) => setPublico(e.target.checked)} />
          <span className={css.rotulo}>{t('admin.plano.publico')}</span>
        </label>
        <div className={css.grade2}>
          {LIMITES.map((k) => (
            <Field key={k} rotulo={t(`admin.plano.limite.${k}`)} className={css.campo} classeDoRotulo={css.rotulo}>
              {(campo) => (
                <input
                  {...campo}
                  type="number"
                  min={0}
                  placeholder="∞"
                  value={limites[k] ?? ''}
                  onChange={(e) => setLimites({ ...limites, [k]: e.target.value })}
                  className={css.entrada}
                />
              )}
            </Field>
          ))}
        </div>
        <div className={css.acoes}>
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
