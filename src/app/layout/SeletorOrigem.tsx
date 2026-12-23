// O seletor da origem atual na barra (F4-T05.a; antes em `Navbar.jsx` 29-31 e 98-165): lista em A-Z (pt-BR), ou o
// botão "+ Criar 1ª Origem" sem nenhuma, e o "+" que abre o modal de origens (SHELL-16, SHELL-17). CSS Modules desde a
// F5-T02.d; as origens são as entidades desde a F13-T04.
import { Calendar, Plus } from 'lucide-react';
import { useMemo } from 'react';

import { t } from '@plataforma/i18n/t';
import type { OrigemDaLista } from '@modulos/origens/publico/ui';
import { ordenarPorNome } from '@plataforma/dominio/ordenacao';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';

import css from './SeletorOrigem.module.css';

interface Props {
  readonly origens: readonly OrigemDaLista[];
  readonly origemAtual: string;
  readonly escolher: (id: string) => void;
  readonly abrirOrigens: () => void;
}

export function SeletorOrigem({ origens, origemAtual, escolher, abrirOrigens }: Props) {
  const podeGerirOrigens = usePodeOpcional('origem.editar', true);
  const ordenadas = useMemo(() => ordenarPorNome(origens), [origens]);

  return (
    <div className={css.seletor}>
      <Calendar size={16} color="var(--primary)" aria-hidden="true" />
      <span className={css.rotulo}>{t('shell.origem.rotulo')}</span>

      {ordenadas.length > 0 ? (
        <select
          aria-label={t('shell.origem.rotulo')}
          value={origemAtual || ''}
          onChange={(e) => escolher(e.target.value)}
          className={css.lista}
        >
          {ordenadas.map((origem) => (
            <option key={origem.id} value={origem.id} className={css.opcao}>
              {origem.nome}
            </option>
          ))}
        </select>
      ) : podeGerirOrigens ? (
        <button type="button" onClick={abrirOrigens} className={css.criar}>
          {t('shell.origem.criarPrimeira')}
        </button>
      ) : null}

      {podeGerirOrigens && (
        <button
          type="button"
          onClick={abrirOrigens}
          title={t('shell.origem.adicionar')}
          aria-label={t('shell.origem.adicionar')}
          className={css.adicionar}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
