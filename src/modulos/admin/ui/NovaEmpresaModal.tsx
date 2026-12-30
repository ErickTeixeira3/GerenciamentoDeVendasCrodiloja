import { useRef, useState, type FormEvent } from 'react';

import type { EntradaDeNovaEmpresa } from '@modulos/empresa/publico/aplicacao';
import { t } from '@plataforma/i18n/t';
import { Janela } from '@plataforma/ui/componentes/Janela';

import type { PlanoCadastrado } from '../aplicacao/planos';
import css from './TelaDeAdmin.module.css';

interface Props {
  readonly aberto: boolean;
  readonly aoFechar: () => void;
  readonly planos: readonly PlanoCadastrado[];
  readonly aoCriar: (entrada: EntradaDeNovaEmpresa, plano: PlanoCadastrado) => Promise<boolean>;
}

export function NovaEmpresaModal({ aberto, aoFechar, planos, aoCriar }: Props) {
  const [empresaId, setEmpresaId] = useState('');
  const [nome, setNome] = useState('');
  const [titularUid, setTitularUid] = useState('');
  const [titularNome, setTitularNome] = useState('');
  const [nomeDaLoja, setNomeDaLoja] = useState('Principal');
  const [planoId, setPlanoId] = useState(planos[0]?.id ?? 'interno');
  const [salvando, setSalvando] = useState(false);
  const primeiroCampo = useRef<HTMLInputElement>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const plano = planos.find((p) => p.id === planoId) ?? planos[0];
    if (!plano) return;
    setSalvando(true);
    try {
      const ok = await aoCriar(
        {
          empresaId: empresaId.trim(),
          nome: nome.trim(),
          titularUid: titularUid.trim(),
          titularNome: titularNome.trim() || 'Titular',
          nomeDaLoja: nomeDaLoja.trim() || 'Principal',
        },
        plano,
      );
      if (ok) aoFechar();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Janela aberta={aberto} aoFechar={aoFechar} titulo={t('admin.novaEmpresa')} focoInicial={primeiroCampo}>
      <form onSubmit={(e) => void enviar(e)} className={css.formulario}>
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.empresa.id')}</span>
          <input
            ref={primeiroCampo}
            value={empresaId}
            onChange={(e) => setEmpresaId(e.target.value)}
            required
            className={css.entrada}
          />
        </label>
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.empresa.nome')}</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required className={css.entrada} />
        </label>
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.empresa.titularUid')}</span>
          <input value={titularUid} onChange={(e) => setTitularUid(e.target.value)} required className={css.entrada} />
        </label>
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.empresa.titularNome')}</span>
          <input
            value={titularNome}
            onChange={(e) => setTitularNome(e.target.value)}
            required
            className={css.entrada}
          />
        </label>
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.empresa.lojaNome')}</span>
          <input value={nomeDaLoja} onChange={(e) => setNomeDaLoja(e.target.value)} required className={css.entrada} />
        </label>
        <label className={css.campo}>
          <span className={css.rotulo}>{t('admin.empresa.plano')}</span>
          <select value={planoId} onChange={(e) => setPlanoId(e.target.value)} className={css.entrada}>
            {planos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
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
