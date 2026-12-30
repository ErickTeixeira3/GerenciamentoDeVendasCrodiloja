import { useRef, useState, type FormEvent } from 'react';

import { LIMITES } from '@plataforma/assinatura/assinatura';
import { t } from '@plataforma/i18n/t';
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
          <label className={css.campo}>
            <span className={css.rotulo}>{t('admin.plano.id')}</span>
            <input
              ref={primeiroCampo}
              value={id}
              onChange={(e) => setId(e.target.value)}
              required
              className={css.entrada}
            />
          </label>
        )}
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.plano.nome')}</span>
          <input
            ref={plano ? primeiroCampo : undefined}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            className={css.entrada}
          />
        </label>
        <div className={css.grade2}>
          <label className={css.campo}>
            <span className={css.rotulo}>{t('admin.plano.testeDias')}</span>
            <input
              type="number"
              min={0}
              value={testeDias}
              onChange={(e) => setTesteDias(e.target.value)}
              className={css.entrada}
            />
          </label>
          <label className={css.campo}>
            <span className={css.rotulo}>{t('admin.plano.ordem')}</span>
            <input
              type="number"
              min={0}
              value={ordem}
              onChange={(e) => setOrdem(e.target.value)}
              className={css.entrada}
            />
          </label>
        </div>
        <label className={css.acoes}>
          <input type="checkbox" checked={publico} onChange={(e) => setPublico(e.target.checked)} />
          <span className={css.rotulo}>{t('admin.plano.publico')}</span>
        </label>
        <div className={css.grade2}>
          {LIMITES.map((k) => (
            <label key={k} className={css.campo}>
              <span className={css.rotulo}>{k}</span>
              <input
                type="number"
                min={0}
                placeholder="∞"
                value={limites[k] ?? ''}
                onChange={(e) => setLimites({ ...limites, [k]: e.target.value })}
                className={css.entrada}
              />
            </label>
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
