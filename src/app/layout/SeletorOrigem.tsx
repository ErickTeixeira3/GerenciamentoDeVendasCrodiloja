// O seletor da origem atual na barra (F4-T05.a; antes em `Navbar.jsx` 29-31 e 98-165): lista em A-Z (pt-BR), ou o
// botão "+ Criar 1ª Origem" sem nenhuma, e o "+" que abre o modal de origens (SHELL-16, SHELL-17). CSS Modules desde a
// F5-T02.d.
import { Calendar, Plus } from 'lucide-react';
import { useMemo } from 'react';

import { t } from '@plataforma/i18n/t';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';
import { usePodeOpcional } from '@plataforma/ui/sessao/useSessao';

import css from './SeletorOrigem.module.css';

interface Props {
  readonly origens: ListaDeTelaV1;
  readonly origemAtual: string;
  readonly escolher: (id: string) => void;
  readonly abrirOrigens: () => void;
}

const nomeDe = (origem: ListaDeTelaV1[number]) => (typeof origem['nome'] === 'string' ? origem['nome'] : '');

export function SeletorOrigem({ origens, origemAtual, escolher, abrirOrigens }: Props) {
  const podeGerirOrigens = usePodeOpcional('origem.editar', true);
  const ordenadas = useMemo(
    () => [...origens].sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), 'pt-BR', { sensitivity: 'base' })),
    [origens],
  );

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
              {nomeDe(origem)}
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
