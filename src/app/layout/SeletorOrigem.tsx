// O seletor da origem atual na barra (F4-T05.a; antes em `Navbar.jsx` 29-31 e 98-165): lista em A-Z (pt-BR), ou o
// botão "+ Criar 1ª Origem" sem nenhuma, e o "+" que abre o modal de origens (SHELL-16, SHELL-17).
import { Calendar, Plus } from 'lucide-react';
import { useMemo } from 'react';

import { t } from '@plataforma/i18n/t';
import type { ListaDeTelaV1 } from '@plataforma/ui/dados/storeDeColecao';

interface Props {
  readonly origens: ListaDeTelaV1;
  readonly origemAtual: string;
  readonly escolher: (id: string) => void;
  readonly abrirOrigens: () => void;
}

const nomeDe = (origem: ListaDeTelaV1[number]) => (typeof origem['nome'] === 'string' ? origem['nome'] : '');

export function SeletorOrigem({ origens, origemAtual, escolher, abrirOrigens }: Props) {
  const ordenadas = useMemo(
    () => [...origens].sort((a, b) => nomeDe(a).localeCompare(nomeDe(b), 'pt-BR', { sensitivity: 'base' })),
    [origens],
  );

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        background: 'var(--bg-surface-elevated)',
        padding: '4px 8px 4px 12px',
        borderRadius: 'var(--radius-full)',
        border: '1px solid var(--border-strong)',
        gap: '8px',
        maxWidth: '100%',
      }}
    >
      <Calendar size={16} color="var(--primary)" />
      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{t('shell.origem.rotulo')}</span>

      {ordenadas.length > 0 ? (
        <select
          value={origemAtual || ''}
          onChange={(e) => escolher(e.target.value)}
          style={{
            background: 'transparent',
            border: 'none',
            padding: '4px 6px',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          {ordenadas.map((origem) => (
            <option
              key={origem.id}
              value={origem.id}
              style={{ background: 'var(--bg-surface)', color: 'var(--text-primary)' }}
            >
              {nomeDe(origem)}
            </option>
          ))}
        </select>
      ) : (
        <button
          onClick={abrirOrigens}
          style={{
            background: 'transparent',
            color: 'var(--warning)',
            fontSize: '13px',
            fontWeight: 600,
            padding: '4px 6px',
          }}
        >
          {t('shell.origem.criarPrimeira')}
        </button>
      )}

      <button
        onClick={abrirOrigens}
        title={t('shell.origem.adicionar')}
        style={{
          background: 'var(--bg-surface-hover)',
          color: 'var(--text-primary)',
          width: '26px',
          height: '26px',
          borderRadius: 'var(--radius-full)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '16px',
          fontWeight: 700,
        }}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
