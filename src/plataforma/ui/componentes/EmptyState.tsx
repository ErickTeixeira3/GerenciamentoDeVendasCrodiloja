// Estado vazio (F5-T02.b; "Nenhum produto encontrado…" de hoje): o ícone grande, o título, a explicação e uma ação
// opcional, num cartão ou solto (dentro de outra caixa).
import type { ReactNode } from 'react';

import { classes } from './classes';
import css from './EmptyState.module.css';

export interface EmptyStateProps {
  readonly titulo: ReactNode;
  readonly icone?: ReactNode;
  readonly descricao?: ReactNode;
  readonly acao?: ReactNode;
  readonly cartao?: boolean;
  readonly className?: string | undefined;
}

export function EmptyState({ titulo, icone, descricao, acao, cartao = true, className }: EmptyStateProps) {
  return (
    <div className={classes(css.vazio, cartao && css.cartao, className)}>
      {icone && (
        <div className={css.icone} aria-hidden="true">
          {icone}
        </div>
      )}
      <h3 className={css.titulo}>{titulo}</h3>
      {descricao && <p className={css.descricao}>{descricao}</p>}
      {acao && <div className={css.acao}>{acao}</div>}
    </div>
  );
}
